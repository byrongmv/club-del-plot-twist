import Link from "next/link";
import AtmosphericImage from "@/components/ui/AtmosphericImage";
import { IMAGES } from "@/lib/images";

// Desktop: el texto vive en la mitad izquierda sobre la foto, así que
// necesita oscurecer de izquierda a derecha. Móvil: el texto pasa a ocupar
// casi todo el ancho (ya no hay una mitad libre para la foto), así que un
// degradado horizontal ya no protege nada — se oscurece de abajo hacia
// arriba en su lugar, y el contenido se ancla abajo (justify-end) para
// caer justo sobre esa zona oscura.
const HERO_OVERLAY_GRADIENT_DESKTOP =
  "linear-gradient(to right, color-mix(in srgb, var(--color-ink) 92%, transparent) 0%, transparent 100%)";
const HERO_OVERLAY_GRADIENT_MOBILE =
  "linear-gradient(to top, color-mix(in srgb, var(--color-ink) 95%, transparent) 0%, transparent 65%)";

export default function Hero() {
  return (
    <section className="relative h-[480px] overflow-hidden rounded-card">
      <AtmosphericImage asset={IMAGES.heroBackground} sizes="100vw" />
      <div
        className="absolute inset-0 lg:hidden"
        style={{ background: HERO_OVERLAY_GRADIENT_MOBILE }}
      />
      <div
        className="absolute inset-0 hidden lg:block"
        style={{ background: HERO_OVERLAY_GRADIENT_DESKTOP }}
      />

      <div className="relative flex h-full flex-col justify-end gap-4 p-6 sm:gap-5 sm:p-8 lg:max-w-[55%] lg:justify-center lg:gap-6 lg:p-12">
        <p className="text-sm text-sand">Bienvenido a</p>

        <div className="relative w-fit">
          {/* Los ✦ decorativos están calibrados en px absolutos para el
              tamaño de texto de desktop (text-6xl) — a un tamaño menor
              quedarían mal ubicados. Más simple ocultarlos en móvil que
              recalibrar tres posiciones para cada breakpoint. */}
          <span
            aria-hidden
            className="absolute -left-6 -top-2 hidden text-sm text-gold/40 lg:inline"
          >
            ✦
          </span>
          <span
            aria-hidden
            className="absolute -right-8 top-1/3 hidden text-2xl text-gold/60 lg:inline"
          >
            ✦
          </span>
          <span
            aria-hidden
            className="absolute -bottom-2 left-12 hidden text-sm text-gold/80 lg:inline"
          >
            ✦
          </span>

          <h1 className="font-display text-4xl leading-tight text-cream sm:text-5xl lg:text-6xl">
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

        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
          <Link
            href="/resenas"
            className="rounded-soft bg-parchment px-6 py-3 text-center text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)]"
          >
            Explorar reseñas ✦
          </Link>
          <Link
            href="/recomendaciones"
            className="rounded-soft border border-gold/40 bg-transparent px-6 py-3 text-center text-sm text-cream transition-colors duration-300 hover:border-gold/70"
          >
            Recomendaciones
          </Link>
        </div>
      </div>
    </section>
  );
}
