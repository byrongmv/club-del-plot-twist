import LoginForm from "./LoginForm";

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
