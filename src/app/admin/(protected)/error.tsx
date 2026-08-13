"use client";

import { useEffect } from "react";

// Red de seguridad para todo /admin/** protegido (§4.3): la validación del
// lado cliente en ReviewForm ya evita el caso real (portada de más de
// MAX_COVER_BYTES), pero el límite de body de una Server Action se aplica
// ANTES de que nuestro código corra — si algo igual se cuela (JS
// deshabilitado, una petición armada a mano), Next.js lanza una excepción
// ahí mismo, y sin este boundary eso rompe la página entera en vez de
// mostrar un error legible. Mismo criterio que con Turnstile (actions.ts,
// resena/[slug]): nunca una página rota por un fallo esperable.
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const isBodyTooLarge = /body exceeded|exceeded.{0,20}limit/i.test(
    error.message,
  );

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="font-display text-2xl text-cream">Algo salió mal ✦</p>
      <p className="text-sm text-sand">
        {isBodyTooLarge
          ? "El archivo que intentaste subir es demasiado grande. La portada admite hasta 2 MB — usa una imagen más liviana e intenta de nuevo."
          : "No se pudo completar la acción. Intenta de nuevo."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-soft bg-parchment px-6 py-3 text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)]"
      >
        Reintentar
      </button>
    </div>
  );
}
