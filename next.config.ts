import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "covers.openlibrary.org" },
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },

  // Límite del body de Server Actions (§4.3): Next.js corta en 1 MB por
  // defecto — menos que MAX_COVER_BYTES (2 MB, src/lib/reviewSchema.ts),
  // así que una portada de más de 1 MB nunca llegaba a nuestra validación
  // server-side: Next la rechazaba antes, con una página rota en vez de un
  // error de formulario. 3mb = los 2 MB de portada + margen para el resto
  // del formulario (la reseña no tiene límite de caracteres, §3.2) y el
  // overhead propio de multipart/form-data (boundaries, headers de cada
  // parte — unos 10-20 KB según la documentación de Next.js).
  experimental: {
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },

  // Cabeceras de seguridad (§4.4) que NO dependen de un valor por request
  // — la Content-Security-Policy sí depende de un nonce único por request
  // y vive en proxy.ts, no aquí (ver ese archivo para el porqué).
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // Este sitio no usa cámara, micrófono ni geolocalización.
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          // Solo en producción: en desarrollo el server corre en http://
          // (§1, puerto 3001) y HSTS fuerza https incluso ahí, dejando el
          // sitio inalcanzable hasta limpiar el estado HSTS del navegador.
          ...(isProd
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
