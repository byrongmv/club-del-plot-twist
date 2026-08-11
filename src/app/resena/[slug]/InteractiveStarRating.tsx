"use client";

import { useEffect, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getVoterToken } from "@/lib/voterToken";
import { submitRating } from "./actions";

const POSITIONS = [1, 2, 3, 4, 5] as const;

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
  const [isPending, startTransition] = useTransition();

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
        if (data) setMyRating(data.score);
      });
  }, [reviewId, targetType]);

  function handleClick(score: number) {
    setError(null);
    setMyRating(score);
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
      <div
        className="mt-2 flex items-center gap-1"
        onMouseLeave={() => setHoverRating(0)}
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
              size={22}
              className={
                n <= display
                  ? "fill-gold text-gold transition-colors duration-300"
                  : "text-sand/30 transition-colors duration-300"
              }
            />
          </button>
        ))}
      </div>
      {initialCount > 0 && (
        <p className="mt-1 text-xs text-sand">
          {initialAverage?.toFixed(1)} · {initialCount} voto
          {initialCount === 1 ? "" : "s"}
        </p>
      )}
      {error && <p className="mt-1 text-xs text-gold">{error}</p>}
    </div>
  );
}
