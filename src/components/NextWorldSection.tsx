import AtmosphericImage from "@/components/ui/AtmosphericImage";
import { IMAGES } from "@/lib/images";
import type { ImageAsset } from "@/lib/images";

const CARD_OVERLAY_GRADIENT =
  "linear-gradient(to top, color-mix(in srgb, var(--color-ink) 90%, transparent) 0%, color-mix(in srgb, var(--color-ink) 20%, transparent) 100%)";

function WorldCard({
  background,
  title,
  description,
  cta,
}: {
  background: ImageAsset;
  title: string;
  description: string;
  cta: string;
}) {
  return (
    <div className="group relative h-full overflow-hidden rounded-card">
      <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
        <AtmosphericImage asset={background} sizes="50vw" />
      </div>
      <div
        className="absolute inset-0"
        style={{ background: CARD_OVERLAY_GRADIENT }}
      />

      <div className="relative flex h-full flex-col justify-end gap-2 p-6">
        <h3 className="font-display text-2xl text-cream">{title}</h3>
        <p className="text-sm text-sand">{description}</p>
        <button className="mt-2 w-fit rounded-soft border border-line bg-ink/40 px-4 py-2 text-sm text-cream transition-colors duration-300 hover:border-gold/40">
          {cta}
        </button>
      </div>
    </div>
  );
}

export default function NextWorldSection() {
  return (
    <div className="flex h-full flex-col rounded-card border border-line bg-surface p-6">
      <h2 className="font-display text-xl text-cream">
        Elige tu próximo mundo<sup className="text-xs text-gold">✦</sup>
      </h2>

      <div className="mt-4 grid flex-1 grid-cols-2 gap-4">
        <WorldCard
          background={IMAGES.bookCardBackground}
          title="Libros"
          description="Historias que viven en páginas."
          cta="Explorar libros →"
        />
        <WorldCard
          background={IMAGES.movieCardBackground}
          title="Películas"
          description="Historias que cobran vida en pantalla."
          cta="Explorar películas →"
        />
      </div>
    </div>
  );
}
