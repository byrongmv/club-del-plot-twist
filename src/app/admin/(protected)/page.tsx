import { ADMIN_DISPLAY_NAME } from "@/lib/config";
import { logout } from "../actions";

export default function AdminPanelPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        <p className="text-xs tracking-[0.3em] text-sand uppercase">
          Panel de administración
        </p>
        <h1 className="mt-3 font-display text-3xl text-cream">
          Bienvenida, {ADMIN_DISPLAY_NAME}
        </h1>
        <p className="mt-2 text-sm text-sand">
          El formulario para publicar reseñas llega en el siguiente paso.
        </p>

        <form action={logout} className="mt-8">
          <button
            type="submit"
            className="rounded-soft border border-line px-6 py-3 text-sm text-cream transition-colors duration-300 hover:border-gold/40"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}
