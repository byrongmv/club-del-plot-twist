import LoginForm from "./LoginForm";

// Requerido por el CSP con nonce de proxy.ts (§4.4): sin esto, Next
// prerenderiza esta página en build time, cuando no hay request (ni por
// tanto nonce) para inyectar en sus scripts — el login es además la
// última página donde uno querría un bundle de React sin hidratar.
export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <p className="text-xs tracking-[0.3em] text-sand uppercase">
            Acceso privado
          </p>
          <h1 className="mt-3 font-display text-3xl text-cream">
            Club del Plot Twist<sup className="text-sm text-gold">✦</sup>
          </h1>
          <p className="mt-2 text-sm text-sand">
            Solo la administradora entra por aquí.
          </p>
        </div>

        <div className="mt-8 rounded-card border border-line bg-surface p-8">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
