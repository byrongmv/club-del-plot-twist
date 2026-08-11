"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Star } from "lucide-react";
import StarRating from "@/components/ui/StarRating";
import { createClient } from "@/lib/supabase/client";
import { getVoterToken } from "@/lib/voterToken";
import { submitRating } from "./actions";

const POSITIONS = [1, 2, 3, 4, 5] as const;
const UPDATED_MESSAGE_MS = 1800;

type Feedback = { kind: "first" | "updated"; score: number };

export default function InteractiveStarRating({
  label,
  reviewId,
  targetType,
  initialAverage,
  initialCount,
}: {
  label: string;
  reviewId: string;
  targetType: "pelicula" | "resena";
  initialAverage: number | null;
  initialCount: number;
}) {
  const [myRating, setMyRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  // Se incrementa en cada voto para remontar la fila de estrellas y así
  // volver a disparar la animación de pulso (una animación CSS ya
  // reproducida no se repite sin remontar el elemento).
  const [pulseNonce, setPulseNonce] = useState(0);
  const [isPending, startTransition] = useTransition();
  const updatedTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // ¿Este navegador ya votó? Lectura pública directa (RLS: ratings_select_public),
  // no hace falta pasar por un server action para esto — solo la
  // escritura necesita calcular ip_hash en el servidor.
  useEffect(() => {
    const token = getVoterToken();
    if (!token) return;

    const supabase = createClient();
    supabase
      .from("ratings")
      .select("score")
      .eq("review_id", reviewId)
      .eq("voter_token", token)
      .eq("target_type", targetType)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setMyRating(data.score);
          // Sin animación de "actualizado": es la carga de un voto previo,
          // no algo que el visitante acaba de hacer en esta visita.
          setFeedback({ kind: "first", score: data.score });
        }
      });
  }, [reviewId, targetType]);

  useEffect(() => {
    return () => clearTimeout(updatedTimeoutRef.current);
  }, []);

  function handleClick(score: number) {
    setError(null);
    const isUpdate = myRating !== null;
    setMyRating(score);
    setPulseNonce((n) => n + 1);
    setFeedback({ kind: isUpdate ? "updated" : "first", score });

    clearTimeout(updatedTimeoutRef.current);
    if (isUpdate) {
      updatedTimeoutRef.current = setTimeout(() => {
        setFeedback({ kind: "first", score });
      }, UPDATED_MESSAGE_MS);
    }

    const token = getVoterToken();
    startTransition(async () => {
      const result = await submitRating(reviewId, targetType, score, token);
      if (result.error) setError(result.error);
    });
  }

  const display = hoverRating || myRating || 0;

  return (
    <div>
      <p className="text-xs tracking-wide text-sand uppercase">{label}</p>

      {/* El promedio de la comunidad: deliberadamente NO interactivo —
          estrellas chicas, sin hover, sin cursor de botón (StarRating no
          tiene <button>s) — para que de un vistazo no se confunda con el
          control de abajo. La etiqueta lleva el número adentro del texto,
          no como título aparte, para leerse de corrido. */}
      <div className="mt-2 flex items-center gap-2 text-sand/60">
        <StarRating rating={initialAverage ?? 0} size={13} />
        <span className="text-xs">
          {initialCount > 0
            ? `Promedio del club: ${initialAverage?.toFixed(1)} · ${initialCount} voto${initialCount === 1 ? "" : "s"}`
            : "Promedio del club: todavía sin votos"}
        </span>
      </div>

      {/* Separador real (borde), no solo una etiqueta encima, para que el
          bloque interactivo de abajo se sienta como una cosa aparte. */}
      <div className="mt-4 border-t border-line/60 pt-4">
        <p className="text-xs font-medium tracking-wide text-cream uppercase">
          Tu calificación
        </p>
        <div
          key={pulseNonce}
          className="mt-2 flex items-center gap-1.5"
          onMouseLeave={() => setHoverRating(0)}
          title="1 estrella es la más baja, 5 la más alta"
        >
          {POSITIONS.map((n) => (
            <button
              key={n}
              type="button"
              disabled={isPending}
              aria-label={`${n} estrella${n > 1 ? "s" : ""}`}
              onMouseEnter={() => setHoverRating(n)}
              onClick={() => handleClick(n)}
              className="p-0.5 disabled:cursor-wait"
            >
              <Star
                size={26}
                className={
                  n <= display
                    ? `fill-gold text-gold transition-colors duration-300 ${pulseNonce > 0 && myRating !== null && n <= myRating ? "animate-star-pulse" : ""}`
                    : "text-sand/30 transition-colors duration-300"
                }
              />
            </button>
          ))}
        </div>

        <div className="mt-1 min-h-[1rem]">
          {feedback && (
            <p key={feedback.kind} className="animate-fade-in text-xs text-gold">
              {feedback.kind === "updated"
                ? "Calificación actualizada"
                : `Tu calificación: ${feedback.score} ✦`}
            </p>
          )}
        </div>

        {error && <p className="text-xs text-gold">{error}</p>}
      </div>
    </div>
  );
}
