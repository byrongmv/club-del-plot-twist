"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { CommentState } from "./actions";

const initialState: CommentState = { error: null };

export default function CommentForm({
  action,
}: {
  action: (
    prevState: CommentState,
    formData: FormData,
  ) => Promise<CommentState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  // Controlados a propósito (misma razón que en ReviewForm): si el
  // filtro de moderación o cualquier otro chequeo del servidor rechaza el
  // envío, el texto NUNCA debe perderse (§3.7) — con inputs no
  // controlados, React 19 los resetea después de cada envío del form
  // action aunque la acción solo devuelva un error.
  const [alias, setAlias] = useState("");
  const [content, setContent] = useState("");
  const loadedAtRef = useRef(Date.now());

  useEffect(() => {
    if (state.success) {
      setAlias("");
      setContent("");
      loadedAtRef.current = Date.now();
    }
  }, [state]);

  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {/* Honeypot (§3.7b): invisible para una persona, un bot lo rellena. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="sr-only"
        aria-hidden="true"
      />
      <input type="hidden" name="loadedAt" value={loadedAtRef.current} />

      <div>
        <label
          htmlFor="alias"
          className="text-xs tracking-wide text-sand uppercase"
        >
          Tu nombre
        </label>
        <input
          id="alias"
          name="alias"
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
          placeholder="Cómo quieres firmar tu comentario"
          className="mt-2 h-11 w-full rounded-soft border border-line bg-surface px-4 text-sm text-cream placeholder:text-sand/60 transition-colors duration-300 focus:border-gold/40 focus:outline-none"
        />
        {errors.alias && (
          <p className="mt-1 text-xs text-gold">{errors.alias}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="content"
          className="text-xs tracking-wide text-sand uppercase"
        >
          Comentario
        </label>
        <textarea
          id="content"
          name="content"
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Qué te pareció…"
          className="mt-2 w-full resize-y rounded-soft border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-cream placeholder:text-sand/60 transition-colors duration-300 focus:border-gold/40 focus:outline-none"
        />
        {errors.content && (
          <p className="mt-1 text-xs text-gold">{errors.content}</p>
        )}
      </div>

      {state.error && (
        <p className="rounded-soft border border-gold/30 bg-surface px-4 py-3 text-sm text-gold">
          {state.error}
        </p>
      )}

      <p className="text-xs text-sand">
        No incluyas datos personales tuyos ni de terceros.
      </p>

      <button
        type="submit"
        disabled={isPending}
        className="w-fit rounded-soft bg-parchment px-6 py-3 text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Enviando…" : "Comentar"}
      </button>
    </form>
  );
}
