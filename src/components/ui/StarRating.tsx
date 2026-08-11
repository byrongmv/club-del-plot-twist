import { Star, StarHalf } from "lucide-react";

const POSITIONS = [1, 2, 3, 4, 5] as const;

export default function StarRating({
  rating,
  size = 14,
}: {
  rating: number;
  size?: number;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {POSITIONS.map((position) => {
        if (rating >= position) {
          return (
            <Star key={position} size={size} className="fill-gold text-gold" />
          );
        }
        if (rating >= position - 0.5) {
          return (
            <StarHalf
              key={position}
              size={size}
              className="fill-gold text-gold"
            />
          );
        }
        return <Star key={position} size={size} className="text-sand/30" />;
      })}
    </div>
  );
}
