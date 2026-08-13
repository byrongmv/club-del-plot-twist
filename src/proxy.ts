import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseUrl, supabasePublishableKey } from "@/lib/supabase/env";

// CSP con nonce (§4.4) — trampa #1 documentada en CLAUDE.md: Next.js
// inyecta scripts inline propios (framework + bundles de cada página), así
// que un script-src estricto sin 'unsafe-inline' los bloquearía. La
// solución oficial (docs.nextjs.org/.../content-security-policy, Next
// 16.3) es generar un nonce por request aquí en el proxy y dejar que Next
// lo aplique automáticamente a sus propios scripts durante el SSR — pero
// eso solo pasa en renderizado DINÁMICO: una página prerenderizada en build
// time no tiene request del que sacar un nonce. Cada page.tsx que no
// consulta Supabase (y por tanto no era ya dinámico de por sí: cookies()
// fuerza dinámico) lleva su propio `export const dynamic = "force-dynamic"`
// — ver mi-club, unete, sobre-nosotros, creditos y admin/login.
//
// 'strict-dynamic' en script-src: un script con el nonce correcto (como el
// de Turnstile, ver CommentForm) puede cargar lo que necesite sin que ese
// host también esté en la lista — pero se deja igual challenges.cloudflare.com
// explícito como respaldo para navegadores que no soportan strict-dynamic.
//
// style-src — trampa #2, confirmada empíricamente (no solo de CLAUDE.md):
// probé primero con nonce en style-src + 'unsafe-inline' como respaldo,
// asumiendo que el navegador ignoraría el 'unsafe-inline' redundante como
// hace en script-src. En la práctica NO fue redundante — React aplica los
// estilos inline (el prop `style`) elemento por elemento vía la CSSOM en
// CADA render, no solo html-to-image al exportar: eso pasó en la home, en
// /mi-club, en el buscador, en el login, en la reseña — en TODA página con
// `style={{...}}` en algún componente (AtmosphericImage, MeliCarousel,
// ExportCard, el ancho fijo de la tarjeta de exportación, etc.), y salió
// bloqueado en la consola cada vez, con exactamente este mensaje de Chrome:
// "'unsafe-inline' is ignored if either a hash or nonce value is present
// in the source list" — el nonce en style-src neutraliza el respaldo, no
// al revés. Ahí es donde CLAUDE.md ya avisaba "un style-src que permita
// inline": no hay nonce posible para un atributo style="..." (ninguna spec
// de CSP lo soporta), así que la única forma real de que esto funcione es
// SIN nonce en style-src. Se sacrifica el nonce solo aquí — no en
// script-src, que es donde de verdad importa contra XSS — y queda
// 'unsafe-inline' realmente activo. style-src-attr se deja igual, explícito
// y sin nonce, para que cualquier motor que sí distinga atributo de
// elemento lo tenga resuelto sin ambigüedad.
function buildCsp(nonce: string, isDev: boolean): string {
  const directives = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `style-src-attr 'unsafe-inline'`,
    `img-src 'self' data: blob: https://images.unsplash.com https://images.pexels.com https://covers.openlibrary.org https://image.tmdb.org https://*.supabase.co`,
    `font-src 'self'`,
    // *.supabase.co: la sesión/REST de Supabase se llama tanto desde el
    // servidor (sin CSP) como directamente desde el navegador
    // (InteractiveStarRating consulta ratings vía el cliente browser) — y
    // Storage sirve las portadas desde ese mismo host. Los hosts de
    // remotePatterns (next.config.ts) también, para cuando ShareButtons
    // re-descargue una portada externa antes de exportar el PNG (fetch,
    // no <img>, así que es connect-src y no solo img-src).
    `connect-src 'self' https://*.supabase.co https://images.unsplash.com https://images.pexels.com https://covers.openlibrary.org https://image.tmdb.org`,
    // Upstash: rateLimit.ts importa "server-only" y solo se llama desde
    // server actions — el navegador nunca le habla directamente, así que
    // no necesita entrada aquí. Verificado, no es un descuido.
    `frame-src https://challenges.cloudflare.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    // Solo en producción: en dev el server corre en http://localhost:3001
    // (§1) y esta directiva fuerza a https, dejando el sitio inalcanzable.
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];
  return directives.join("; ");
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const csp = buildCsp(nonce, isDev);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  let response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);

  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request: { headers: requestHeaders } });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
        response.headers.set("Content-Security-Policy", csp);
      },
    },
  });

  // Refresca el token si hace falta. La mayoría de las páginas son
  // públicas para visitantes anónimos (CLAUDE.md §3.1); solo /admin/**
  // exige sesión + is_admin() (§4.2). /admin/login queda fuera del guard
  // a propósito: si no, redirigir ahí mismo crearía un loop infinito.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname.startsWith("/admin") && pathname !== "/admin/login";

  if (isAdminRoute) {
    const isAdmin = user ? (await supabase.rpc("is_admin")).data === true : false;

    if (!isAdmin) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      const redirectResponse = NextResponse.redirect(url);
      redirectResponse.headers.set("Content-Security-Policy", csp);
      return redirectResponse;
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
