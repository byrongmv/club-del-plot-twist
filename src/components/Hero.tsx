import Link from "next/link";
import AtmosphericImage from "@/components/ui/AtmosphericImage";
import { IMAGES } from "@/lib/images";

const HERO_OVERLAY_GRADIENT =
  "linear-gradient(to right, color-mix(in srgb, var(--color-ink) 92%, transparent) 0%, transparent 100%)";

export default function Hero() {
  return (
    <section className="relative h-[480px] overflow-hidden rounded-card">
      <AtmosphericImage asset={IMAGES.heroBackground} sizes="100vw" />
      <div
        className="absolute inset-0"
        style={{ background: HERO_OVERLAY_GRADIENT }}
      />

      <div className="relative flex h-full max-w-[55%] flex-col justify-center gap-6 p-12">
        <p className="text-sm text-sand">Bienvenido a</p>

        <div className="relative w-fit">
          <span
            aria-hidden
            className="absolute -left-6 -top-2 text-sm text-gold/40"
          >
            ✦
          </span>
          <span
            aria-hidden
            className="absolute -right-8 top-1/3 text-2xl text-gold/60"
          >
            ✦
          </span>
          <span
            aria-hidden
            className="absolute -bottom-2 left-12 text-sm text-gold/80"
          >
            ✦
          </span>

          <h1 className="font-display text-6xl leading-tight text-cream">
            El Club del
            <br />
            Plot Twist
          </h1>
        </div>

        <p className="text-sand">
          Reseñas sinceras. Historias que marcan.
          <br />
          Un lugar para los que aman los libros y las películas.
        </p>

        <div className="flex gap-4">
          <Link
            href="/resenas"
            className="rounded-soft bg-parchment px-6 py-3 text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)]"
          >
            Explorar reseñas ✦
          </Link>
          <Link
            href="/recomendaciones"
            className="rounded-soft border border-gold/40 bg-transparent px-6 py-3 text-sm text-cream transition-colors duration-300 hover:border-gold/70"
          >
            Recomendaciones
          </Link>
        </div>
      </div>
    </section>
  );
}
