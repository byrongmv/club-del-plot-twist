import StarRating from "./ui/StarRating";

// Muestra, junto al alias de un comentario, las calificaciones que esa
// misma persona le dio a la obra y/o a la reseña — siempre etiquetadas
// (§ mejoras UX), para que nunca se confunda cuál es cuál. Si no calificó
// nada no renderiza nada.
export default function CommenterRatings({
  mediaType,
  workScore,
  reviewScore,
  size = 10,
}: {
  mediaType: "libro" | "pelicula";
  workScore: number | null;
  reviewScore: number | null;
  size?: number;
}) {
  if (workScore == null && reviewScore == null) return null;

  const workLabel = mediaType === "libro" ? "Libro" : "Película";

  return (
    <span className="flex items-center gap-3 text-[11px] text-sand/70">
      {workScore != null && (
        <span className="flex items-center gap-1">
          {workLabel}
          <StarRating rating={workScore} size={size} />
        </span>
      )}
      {reviewScore != null && (
        <span className="flex items-center gap-1">
          Reseña
          <StarRating rating={reviewScore} size={size} />
        </span>
      )}
    </span>
  );
}
