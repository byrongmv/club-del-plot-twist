import { Star, StarHalf } from "lucide-react";
import AtmosphericImage from "@/components/ui/AtmosphericImage";
import type { Review } from "@/lib/types";

const STAR_POSITIONS = [1, 2, 3, 4, 5] as const;

const MEDIA_LABEL: Record<Review["mediaType"], string> = {
  libro: "Reseña de libro",
  pelicula: "Reseña de película",
};

export default function ReviewCard({ review }: { review: Review }) {
  const { title, author, mediaType, rating, cover } = review;

  return (
    <article className="flex gap-3 rounded-card border border-line bg-surface p-4 transition-all duration-300 hover:-translate-y-1 hover:border-gold/30 hover:shadow-lg">
      <div className="relative aspect-[2/3] w-[70px] shrink-0 overflow-hidden rounded-soft">
        <AtmosphericImage asset={cover} sizes="70px" />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2">
        <div>
          <h3 className="line-clamp-2 font-display text-base text-cream">
            {title}
          </h3>
          <p className="mt-1 text-xs text-sand">{author}</p>
        </div>

        <div className="flex items-center gap-0.5">
          {STAR_POSITIONS.map((position) => {
            if (rating >= position) {
              return (
                <Star key={position} size={12} className="fill-gold text-gold" />
              );
            }
            if (rating >= position - 0.5) {
              return (
                <StarHalf
                  key={position}
                  size={12}
                  className="fill-gold text-gold"
                />
              );
            }
            return <Star key={position} size={12} className="text-sand/30" />;
          })}
        </div>

        <span className="w-fit rounded border border-line px-1.5 py-0.5 text-[9px] tracking-widest text-sand uppercase">
          {MEDIA_LABEL[mediaType]}
        </span>
      </div>
    </article>
  );
}
