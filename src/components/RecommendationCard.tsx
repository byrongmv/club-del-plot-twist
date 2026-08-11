import { Bookmark } from "lucide-react";
import AtmosphericImage from "@/components/ui/AtmosphericImage";
import { IMAGES } from "@/lib/images";

export default function RecommendationCard() {
  return (
    <div className="flex h-full flex-col rounded-card border border-line bg-surface p-6">
      <div className="flex items-start justify-between">
        <h2 className="font-display text-xl text-cream">
          Recomendación del club
        </h2>
        <Bookmark size={18} className="text-sand" />
      </div>

      <div className="mt-4 flex flex-1 gap-4">
        <div className="relative aspect-[2/3] w-2/5 shrink-0 overflow-hidden rounded-soft">
          <AtmosphericImage
            asset={IMAGES.recommendationCover}
            sizes="120px"
          />
        </div>

        <div className="flex flex-1 flex-col justify-between">
          <div>
            <p className="font-display text-sm italic text-cream">
              &ldquo;Cada libro, cada película, nos cambia de alguna
              forma.&rdquo;
            </p>
            <div className="mt-4">
              <p className="text-sm text-cream">La sombra del viento</p>
              <p className="text-sm text-sand">Carlos Ruiz Zafón</p>
            </div>
          </div>

          <button className="mt-4 w-fit whitespace-nowrap rounded-soft border border-line px-3 py-2 text-sm text-cream transition-colors duration-300 hover:border-gold/40">
            Ver reseña completa →
          </button>
        </div>
      </div>
    </div>
  );
}
