"use client";

import { useEffect, useRef, useState } from "react";
import AtmosphericImage from "@/components/ui/AtmosphericImage";
import CarouselArrowButton from "@/components/ui/CarouselArrowButton";
import { IMAGES } from "@/lib/images";

const TRANSITION_MS = 650;
const SIDE_OFFSET = 70; // % del ancho propio de cada foto
const photos = IMAGES.meliPhotos;

// Posición relativa a la foto activa -> transform/opacidad/desenfoque.
// rel 0 = centro (grande, nítida). rel 1 / total-1 = laterales (pequeñas,
// borrosas). El resto (solo aplica con 4+ fotos) queda oculta detrás del
// centro, apenas asomando — con exactamente 3 fotos (photos.length actual)
// rel 1 y total-1 ya cubren las dos únicas posiciones no-centrales, así que
// esa rama de "oculta" nunca se alcanza: el carrusel colapsa solo a
// centro + 2 laterales, sin necesidad de ningún caso especial para 3.
function slideStyle(rel: number, total: number) {
  if (rel === 0) return { x: -50, y: -50, scale: 1.15, opacity: 1, blur: 0, z: 30 };
  if (rel === 1) return { x: -50 + SIDE_OFFSET, y: -50, scale: 0.75, opacity: 0.5, blur: 3, z: 20 };
  if (rel === total - 1) return { x: -50 - SIDE_OFFSET, y: -50, scale: 0.75, opacity: 0.5, blur: 3, z: 20 };
  return { x: -50, y: -54, scale: 0.95, opacity: 0.35, blur: 1, z: 10 };
}

export default function MeliCarousel() {
  const [current, setCurrent] = useState(0);
  const animatingRef = useRef(false);

  useEffect(() => {
    photos.forEach((photo) => {
      const img = new window.Image();
      img.src = photo.src;
    });
  }, []);

  const go = (direction: 1 | -1) => {
    if (animatingRef.current) return;
    animatingRef.current = true;
    setCurrent((c) => (c + direction + photos.length) % photos.length);
    setTimeout(() => {
      animatingRef.current = false;
    }, TRANSITION_MS);
  };

  return (
    <div className="relative py-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
      >
        <span className="font-display text-[8rem] leading-none text-cream/[0.06] sm:text-[12rem]">
          MELI
        </span>
      </div>

      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.04]">
        <filter id="meli-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={4} stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#meli-grain)" />
      </svg>

      <div className="relative mx-auto aspect-[4/5] w-full max-w-[260px] sm:max-w-xs">
        {photos.map((photo, i) => {
          const rel = (i - current + photos.length) % photos.length;
          const s = slideStyle(rel, photos.length);
          return (
            <div
              key={photo.src}
              className="carousel-slide absolute top-1/2 left-1/2 aspect-[4/5] w-[62%] overflow-hidden rounded-card border border-line"
              style={{
                transform: `translate(${s.x}%, ${s.y}%) scale(${s.scale})`,
                opacity: s.opacity,
                filter: s.blur ? `blur(${s.blur}px)` : undefined,
                zIndex: s.z,
              }}
            >
              <AtmosphericImage asset={photo} sizes="260px" />
            </div>
          );
        })}

        <CarouselArrowButton
          direction="left"
          label="Foto anterior"
          onClick={() => go(-1)}
          className="absolute top-1/2 left-0 z-40 -translate-x-1/2 -translate-y-1/2"
        />
        <CarouselArrowButton
          direction="right"
          label="Foto siguiente"
          onClick={() => go(1)}
          className="absolute top-1/2 right-0 z-40 translate-x-1/2 -translate-y-1/2"
        />
      </div>
    </div>
  );
}
