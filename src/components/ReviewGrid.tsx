import Link from "next/link";
import ReviewCard from "@/components/ReviewCard";
import type { Review } from "@/lib/types";

// Reutiliza ReviewCard tal cual (§ instrucción explícita: no duplicarlo) —
// el mismo componente que ya usa el carrusel de inicio, aquí en grilla.
export default function ReviewGrid({
  reviews,
  emptyMessage,
}: {
  reviews: Review[];
  emptyMessage: string;
}) {
  if (reviews.length === 0) {
    return (
      <div className="rounded-card border border-line bg-surface px-6 py-10 text-center text-sm text-sand">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {reviews.map((review) => (
        <Link key={review.slug} href={`/resena/${review.slug}`}>
          <ReviewCard review={review} />
        </Link>
      ))}
    </div>
  );
}
