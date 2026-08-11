"use client";

import { useActionState, useState } from "react";
import type { DeleteReviewState } from "./actions";

const initialState: DeleteReviewState = { error: null };

export default function DeleteReviewButton({
  action,
}: {
  action: (
    prevState: DeleteReviewState,
    formData: FormData,
  ) => Promise<DeleteReviewState>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction, isPending] = useActionState(action, initialState);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-sm text-sand transition-colors duration-300 hover:text-gold"
      >
        Eliminar reseña
      </button>
    );
  }

  return (
    <div className="rounded-card border border-gold/30 bg-surface p-6">
      <p className="text-sm text-cream">
        Esto borra la reseña <strong>para siempre</strong>, junto con todas
        sus calificaciones y comentarios asociados. No se puede deshacer.
      </p>

      {state.error && <p className="mt-3 text-xs text-gold">{state.error}</p>}

      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-soft border border-line px-4 py-2 text-sm text-cream transition-colors duration-300 hover:border-gold/40"
        >
          Cancelar
        </button>
        <form action={formAction}>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-soft border border-gold/60 px-4 py-2 text-sm text-gold transition-colors duration-300 hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Eliminando…" : "Sí, eliminar definitivamente"}
          </button>
        </form>
      </div>
    </div>
  );
}
