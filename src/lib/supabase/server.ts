import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseUrl, supabasePublishableKey } from "@/lib/supabase/env";

// ⚠️ RESTRICCIÓN DE DISEÑO — NUNCA importar la secret key aquí.
//
// Este proyecto solo usa la publishable key (sb_publishable_..., variable
// NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY). La secret key (sb_secret_...,
// equivalente a la antigua service_role) salta TODAS las políticas de RLS
// y por eso está prohibida en esta app: la seguridad depende enteramente
// de RLS (ver CLAUDE.md §4.1). No la agregues a .env.example, no la leas
// con process.env en ningún archivo de src/, ni en cliente ni en servidor.
// Si algún día hace falta (migraciones, crear la admin por SQL), se usa
// manualmente desde una máquina de confianza, nunca importada por la app.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Llamado desde un Server Component: se puede ignorar porque
          // src/proxy.ts ya refresca la sesión en cada request.
        }
      },
    },
  });
}
