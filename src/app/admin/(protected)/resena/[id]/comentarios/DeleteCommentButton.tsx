"use client";

import { useActionState, useState } from "react";
import type { DeleteCommentState } from "./actions";

const initialState: DeleteCommentState = { error: null };

export default function DeleteCommentButton({
  action,
}: {
  action: (
    prevState: DeleteCommentState,
    formData: FormData,
  ) => Promise<DeleteCommentState>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction, isPending] = useActionState(action, initialState);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-xs text-sand transition-colors duration-300 hover:text-gold"
      >
        Eliminar
      </button>
    );
  }

  return (
    <span className="flex flex-wrap items-center gap-3 text-xs">
      <span className="text-gold">¿Eliminar para siempre?</span>
      {state.error && <span className="text-gold">{state.error}</span>}
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="text-sand transition-colors duration-300 hover:text-cream"
      >
        Cancelar
      </button>
      <form action={formAction}>
        <button
          type="submit"
          disabled={isPending}
          className="text-gold underline decoration-gold/40 underline-offset-2 transition-colors duration-300 hover:text-cream disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Eliminando…" : "Sí, eliminar"}
        </button>
      </form>
    </span>
  );
}
