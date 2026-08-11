"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ReviewCard from "@/components/ReviewCard";
import type { Review } from "@/lib/types";

const CARD_WIDTH = 245;
const CARD_GAP = 24;

export default function ReviewCarousel({ reviews }: { reviews: Review[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const updateArrows = () => {
      setCanScrollLeft(el.scrollLeft > 0);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    };

    updateArrows();
    el.addEventListener("scroll", updateArrows);
    window.addEventListener("resize", updateArrows);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      window.removeEventListener("resize", updateArrows);
    };
  }, []);

  const scrollByCard = (direction: 1 | -1) => {
    scrollRef.current?.scrollBy({
      left: direction * (CARD_WIDTH + CARD_GAP),
      behavior: "smooth",
    });
  };

  return (
    <section>
      <h2 className="font-display text-3xl text-cream">
        Últimas reseñas<sup className="text-xs text-gold">✦</sup>
      </h2>

      {reviews.length === 0 ? (
        <div className="mt-6 rounded-card border border-line bg-surface px-6 py-10 text-center text-sm text-sand">
          Todavía no hay reseñas publicadas. Vuelve pronto.
        </div>
      ) : (
        <div className="relative mt-6">
          {canScrollLeft && (
            <button
              type="button"
              aria-label="Reseñas anteriores"
              onClick={() => scrollByCard(-1)}
              className="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-cream transition-colors duration-300 hover:border-gold/40"
            >
              <ChevronLeft size={20} />
            </button>
          )}

          <div
            ref={scrollRef}
            className="scrollbar-hide flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth"
          >
            {reviews.map((review) => (
              <Link
                key={review.slug}
                href={`/resena/${review.slug}`}
                className="w-[245px] shrink-0 snap-start"
              >
                <ReviewCard review={review} />
              </Link>
            ))}
          </div>

          {canScrollRight && (
            <button
              type="button"
              aria-label="Reseñas siguientes"
              onClick={() => scrollByCard(1)}
              className="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-cream transition-colors duration-300 hover:border-gold/40"
            >
              <ChevronRight size={20} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
