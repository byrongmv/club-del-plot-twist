import Link from "next/link";
import { Bookmark } from "lucide-react";
import AtmosphericImage from "@/components/ui/AtmosphericImage";
import StarRating from "@/components/ui/StarRating";
import { createClient } from "@/lib/supabase/server";
import { excerpt } from "@/lib/text";

// "Lo que Meli más recomienda" (§ instrucción): la reseña publicada con
// mejor admin_rating, más reciente entre empatadas. Si hay una de 5
// estrellas, esa es la primera en este orden — sin necesidad de un
// segundo intento "primero busca 5, si no hay cae a la mejor disponible":
// el ORDER BY ya resuelve ambos casos con una sola consulta.
export default async function RecommendationCard() {
  const supabase = await createClient();
  const { data: review } = await supabase
    .from("reviews")
    .select("slug, title, author, review_text, admin_rating, cover_image_url")
    .eq("status", "published")
    .order("admin_rating", { ascending: false, nullsFirst: false })
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <div className="flex h-full flex-col rounded-card border border-line bg-surface p-6">
      <div className="flex items-start justify-between">
        <h2 className="font-display text-xl text-cream">
          Recomendación del club
        </h2>
        <Bookmark size={18} className="text-sand" />
      </div>

      {review ? (
        <Link
          href={`/resena/${review.slug}`}
          className="group mt-4 flex flex-1 gap-4"
        >
          <div className="bg-ink relative aspect-[2/3] w-1/4 shrink-0 overflow-hidden rounded-soft border border-line">
            {review.cover_image_url && (
              <AtmosphericImage
                asset={{
                  src: review.cover_image_url,
                  alt: `Portada de ${review.title}`,
                  treatment: "cover",
                }}
                sizes="90px"
              />
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div>
              {review.review_text && (
                <p className="font-display text-sm text-cream italic">
                  &ldquo;{excerpt(review.review_text, 90)}&rdquo;
                </p>
              )}
              <div className="mt-4">
                <p className="text-sm text-cream">{review.title}</p>
                <p className="text-sm text-sand">{review.author}</p>
              </div>
            </div>

            <div className="mt-4 flex flex-col items-start gap-2">
              <StarRating rating={review.admin_rating ?? 0} size={14} />
              <span className="w-fit rounded-soft border border-line px-3 py-2 text-xs whitespace-nowrap text-cream transition-colors duration-300 group-hover:border-gold/40">
                Ver reseña completa →
              </span>
            </div>
          </div>
        </Link>
      ) : (
        <div className="bg-ink/30 mt-4 flex flex-1 items-center justify-center rounded-soft border border-line px-4 py-6 text-center text-sm text-sand">
          Todavía no hay ninguna recomendación. Vuelve pronto.
        </div>
      )}
    </div>
  );
}
