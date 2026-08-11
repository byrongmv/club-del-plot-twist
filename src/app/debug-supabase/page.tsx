const envStatus = {
  url: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
  publishableKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
};

async function checkConnection(): Promise<{ ok: boolean; message: string }> {
  if (!envStatus.url || !envStatus.publishableKey) {
    return {
      ok: false,
      message:
        "No se intentó conectar: faltan variables de entorno (ver arriba).",
    };
  }

  try {
    // Import dinámico a propósito: src/lib/supabase/env.ts lanza un error
    // al cargarse si faltan variables, y esta página debe poder mostrar
    // el estado de las variables sin morir antes de llegar ahí.
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();

    // auth.getUser() confirma que el cliente habla con Supabase de verdad,
    // sin tocar ninguna tabla de la app (todavía no existen).
    const { error } = await supabase.auth.getUser();

    return {
      ok: true,
      message: error
        ? `Conectado. Sin sesión activa (normal: aún no hay login). Detalle de auth: ${error.message}`
        : "Conectado. El cliente de Supabase respondió correctamente.",
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Error desconocido al conectar.",
    };
  }
}

function StatusBadge({ ok }: { ok: boolean }) {
  return (
    <span
      className={
        ok
          ? "rounded border border-gold/40 px-2 py-0.5 text-xs text-gold"
          : "rounded border border-line px-2 py-0.5 text-xs text-sand"
      }
    >
      {ok ? "presente" : "falta"}
    </span>
  );
}

export default async function DebugSupabasePage() {
  const connection = await checkConnection();

  return (
    <div className="mx-auto max-w-xl px-6 py-16">
      <h1 className="font-display text-3xl text-cream">
        Debug: conexión a Supabase
      </h1>
      <p className="mt-2 text-sm text-sand">
        Página temporal para verificar la configuración. Bórrala cuando
        existan tablas reales que probar.
      </p>

      <div className="mt-8 rounded-card border border-line bg-surface p-6">
        <h2 className="font-display text-lg text-cream">
          Variables de entorno
        </h2>
        <ul className="mt-3 flex flex-col gap-2 text-sm">
          <li className="flex items-center justify-between gap-4">
            <span className="text-sand">NEXT_PUBLIC_SUPABASE_URL</span>
            <StatusBadge ok={envStatus.url} />
          </li>
          <li className="flex items-center justify-between gap-4">
            <span className="text-sand">
              NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
            </span>
            <StatusBadge ok={envStatus.publishableKey} />
          </li>
        </ul>
      </div>

      <div className="mt-4 rounded-card border border-line bg-surface p-6">
        <h2 className="font-display text-lg text-cream">Conexión</h2>
        <p className="mt-3 text-sm text-cream">
          {connection.ok ? "✓ " : "✗ "}
          {connection.message}
        </p>
      </div>
    </div>
  );
}
