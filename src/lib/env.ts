// Validación compartida de variables de entorno requeridas — mismo patrón
// que ya usaba supabase/env.ts, extraído aquí porque ahora lo reutilizan
// también los módulos de Turnstile y Upstash. El acceso a NEXT_PUBLIC_*
// debe seguir siendo literal en el sitio donde se llama (nunca
// process.env[nombreDinamico]): Next.js solo inyecta esas variables en el
// bundle del navegador cuando detecta la referencia de forma estática.
export function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Falta la variable de entorno ${name}. Revisa .env.local (copia .env.example y completa los valores).`,
    );
  }
  return value;
}
