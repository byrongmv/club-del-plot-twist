// El acceso a process.env.NEXT_PUBLIC_* tiene que quedar escrito de forma
// LITERAL (nunca process.env[nombreDinamico]): Next.js solo puede inyectar
// estas variables en el bundle del navegador cuando puede detectar la
// referencia estáticamente en el código. Con acceso dinámico, funciona en
// el servidor (ahí process.env es el de Node de verdad) pero queda
// indefinida en el cliente, y falla en tiempo de ejecución solo ahí.
function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Falta la variable de entorno ${name}. Revisa .env.local (copia .env.example y completa los valores desde el dashboard de Supabase).`,
    );
  }
  return value;
}

export const supabaseUrl = requireEnv(
  "NEXT_PUBLIC_SUPABASE_URL",
  process.env.NEXT_PUBLIC_SUPABASE_URL,
);
export const supabasePublishableKey = requireEnv(
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
