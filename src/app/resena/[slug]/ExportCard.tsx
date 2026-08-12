"use client";

import { useEffect, useRef, useState } from "react";
import StarRating from "@/components/ui/StarRating";

export type ExportCardData = {
  title: string;
  author: string | null;
  mediaType: "libro" | "pelicula";
  coverUrl: string | null;
  adminRating: number;
  excerptText: string;
  displayName: string | null;
};

const MEDIA_LABEL: Record<"libro" | "pelicula", string> = {
  libro: "Reseña de libro",
  pelicula: "Reseña de película",
};

// Un extracto corto flota perdido en el espacio si se ve al mismo tamaño
// que uno largo — se le sube el tamaño para que ocupe con presencia. Uno
// largo (cerca del límite de excerpt(), ~280) se queda como está.
const SHORT_EXCERPT_THRESHOLD = 80;

// Tarjeta dedicada para exportar a PNG (§3.5) — deliberadamente NO es la
// página capturada tal cual. Formato vertical 1080x1350 pensado para verse
// bien en un feed. Restricciones de §2.3 respetadas a propósito en todo
// este árbol: sin background-image en CSS (solo bg-ink, que es
// background-color), <img> real con crossOrigin="anonymous" para la
// portada (nunca next/image aquí), y las fuentes ya vienen self-hosted vía
// next/font (§2.1) — nada de esto rompe html-to-image.
export default function ExportCard({
  data,
  onCoverSettled,
  ref,
}: {
  data: ExportCardData;
  onCoverSettled?: () => void;
  // Debe apuntar a ESTE div raíz (el de 1080x1350), nunca al contenedor
  // que lo esconde fuera de pantalla — ese wrapper lleva position:fixed +
  // left negativo, y html-to-image copia ese estilo computado tal cual al
  // clon que captura. Si se captura el wrapper, el clon hereda esa
  // posición y termina renderizando fuera del área visible del SVG
  // interno de la librería: la exportación sale en blanco, sin error.
  ref?: React.Ref<HTMLDivElement>;
}) {
  const [coverFailed, setCoverFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Esta tarjeta llega ya renderizada en el HTML del servidor (es un
  // componente cliente, pero Next igual la manda en el HTML inicial). Si
  // el navegador ya tenía la portada en caché, puede terminar de cargarla
  // ANTES de que React hidrate y enganche onLoad — ese evento nativo se
  // pierde sin más. Por eso, además de onLoad/onError, se comprueba
  // img.complete apenas se monta.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete) {
      // complete también es true cuando la carga terminó en error —
      // naturalWidth en 0 es la señal de que no es una imagen decodificada.
      if (img.naturalWidth === 0) setCoverFailed(true);
      onCoverSettled?.();
    }
    // Solo debe correr una vez, al montar — no en cada cambio de onCoverSettled.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={ref}
      className="bg-ink flex flex-col px-14 py-14"
      style={{ width: 1080, height: 1350 }}
    >
      {/* Logo más presente que el del sidebar (esta tarjeta es para
          redes), pero sin dominar: "CLUB DEL" se queda chico encima,
          "PLOT TWIST" sube a ~el doble del tamaño anterior y en
          font-display — el cambio de tipografía a Playfair pesa más que
          el tamaño para que se lea como marca, no como texto suelto. */}
      <div className="flex flex-col items-center gap-1">
        <span className="text-gold text-xs tracking-[0.4em] uppercase">
          Club del
        </span>
        <span className="text-cream flex items-center gap-3 font-display text-4xl tracking-wide">
          <span aria-hidden className="text-gold text-xl">
            ✦
          </span>
          Plot Twist
          <span aria-hidden className="text-gold text-xl">
            ✦
          </span>
        </span>
      </div>

      {/* Todo este bloque (portada → firma) se centra como UNA sola
          unidad en el espacio que sobra bajo el logo — así el hueco de un
          extracto corto queda repartido arriba/abajo del conjunto, en vez
          de acumularse entre el extracto y la firma. Los márgenes internos
          van ajustados (no mt-6/mt-8 sueltos) para que se sienta compuesto
          en vez de disperso. */}
      <div className="mt-6 flex flex-1 flex-col items-center justify-center">
        <div className="bg-surface relative aspect-[2/3] w-[360px] overflow-hidden rounded-card border border-line">
          {data.coverUrl && !coverFailed ? (
            // object-cover a propósito (§ ajustes de composición): el
            // marco es 2/3, la proporción natural de portadas de libro y
            // pósters — recorta lo que sobre en vez de dejar bandas
            // vacías. object-position 30% desde arriba encuadra mejor
            // portadas típicas (el foco no suele estar en el borde
            // inferior). Una portada apaisada se recorta bastante, pero
            // es preferible a un hueco: las portadas reales son verticales.
            // eslint-disable-next-line @next/next/no-img-element -- necesita <img> real + crossOrigin, next/image no sirve para exportar (§2.3, §3.5)
            <img
              ref={imgRef}
              src={data.coverUrl}
              alt=""
              crossOrigin="anonymous"
              onLoad={() => onCoverSettled?.()}
              onError={() => {
                setCoverFailed(true);
                onCoverSettled?.();
              }}
              className="h-full w-full object-cover"
              style={{ objectPosition: "center 30%" }}
            />
          ) : (
            <div className="bg-surface h-full w-full" />
          )}
        </div>

        <span className="text-sand mt-5 inline-block rounded border border-line px-3 py-1 text-xs tracking-widest uppercase">
          {MEDIA_LABEL[data.mediaType]}
        </span>

        <h2 className="text-cream mt-3 line-clamp-2 text-center font-display text-4xl leading-tight">
          {data.title}
        </h2>

        {data.author && (
          <p className="text-sand mt-2 line-clamp-1 text-center text-xl">
            {data.author}
          </p>
        )}

        <div className="mt-4">
          <StarRating rating={data.adminRating} size={24} />
        </div>

        <div className="text-gold mt-4 text-lg" aria-hidden>
          ✦
        </div>

        <p
          className={`text-cream mx-auto mt-4 line-clamp-5 max-w-[820px] text-center font-display leading-relaxed italic ${
            data.excerptText.length < SHORT_EXCERPT_THRESHOLD
              ? "text-3xl"
              : "text-xl"
          }`}
        >
          {data.excerptText}
        </p>

        {data.displayName && (
          <p className="text-sand mt-5 text-center text-base">
            por {data.displayName}
          </p>
        )}
      </div>
    </div>
  );
}
