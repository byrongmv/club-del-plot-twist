"use client";

import { useActionState, useState, type ReactNode } from "react";
import { getVoterToken } from "@/lib/voterToken";
import type { CommentState } from "./actions";

const initialState: CommentState = { error: null };

export default function CommentForm({
  action,
  ratings,
}: {
  action: (
    prevState: CommentState,
    formData: FormData,
  ) => Promise<CommentState>;
  ratings: ReactNode;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  // Controlados a propósito (misma razón que en ReviewForm): si el
  // filtro de moderación o cualquier otro chequeo del servidor rechaza el
  // envío, el texto NUNCA debe perderse (§3.7) — con inputs no
  // controlados, React 19 los resetea después de cada envío del form
  // action aunque la acción solo devuelva un error.
  const [alias, setAlias] = useState("");
  const [content, setContent] = useState("");

  // voterToken (localStorage) y loadedAt (Date.now()) son impuros — nunca
  // se calculan durante el render (rompería SSR/hidratación: el servidor
  // y el cliente sacarían valores distintos) ni dentro de un efecto
  // (dispara un setState síncrono innecesario). Se arman en handleExpand,
  // que es un event handler real — ahí llamarlos es normal y seguro. Los
  // campos del formulario no son alcanzables mientras está colapsado, así
  // que "al expandir" es exactamente el momento en que hacen falta — de
  // paso, esto vuelve más estricto el chequeo de "tiempo mínimo" (§3.7b):
  // antes se contaba desde que cargó la página entera, ahora desde que el
  // formulario realmente aparece.
  const [voterToken, setVoterToken] = useState("");
  const [loadedAt, setLoadedAt] = useState<number | undefined>(undefined);

  // Empieza colapsado (mejoras UX): un rechazo del servidor NUNCA lo
  // colapsa — expanded solo cambia acá y en el ajuste de estado de abajo.
  const [expanded, setExpanded] = useState(false);

  function handleExpand() {
    setVoterToken(getVoterToken());
    setLoadedAt(Date.now());
    setExpanded(true);
  }

  // Limpia el formulario cuando un envío tiene éxito — a propósito NO es
  // un useEffect: es el patrón que React documenta para "ajustar estado
  // en respuesta a un cambio" sin efecto (react.dev, "You Might Not Need
  // an Effect"). `state` cambia de identidad cada vez que la Server
  // Action resuelve; lastHandledState evita que esto se repita en un
  // render posterior que no trae un resultado nuevo. Si el envío fue
  // rechazado, esta rama ni se activa: alias/content/expanded quedan tal
  // cual, el texto se conserva (§3.7).
  const [lastHandledState, setLastHandledState] = useState(state);
  if (state !== lastHandledState) {
    setLastHandledState(state);
    if (state.success) {
      setAlias("");
      setContent("");
      setExpanded(false);
    }
  }

  const errors = state.fieldErrors ?? {};

  return (
    <div>
      {!expanded && (
        <button
          type="button"
          onClick={handleExpand}
          className="w-fit rounded-soft border border-line px-6 py-3 text-sm text-cream transition-colors duration-300 hover:border-gold/40 hover:text-gold"
        >
          Comentar ✦
        </button>
      )}

      <div className={`collapsible ${expanded ? "is-expanded" : ""}`}>
        <div>
          <div className="collapsible-content pt-6">
            <form action={formAction} className="flex flex-col gap-6">
              {/* Honeypot (§3.7b): invisible para una persona, un bot lo rellena. */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                className="sr-only"
                aria-hidden="true"
              />
              <input type="hidden" name="loadedAt" value={loadedAt ?? ""} />
              <input type="hidden" name="voterToken" value={voterToken} />

              {/* §mejoras UX: comentario y calificaciones van juntos, como
                  una sola acción de "participar". */}
              <div className="flex flex-wrap gap-10">{ratings}</div>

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
          </div>
        </div>
      </div>
    </div>
  );
}
