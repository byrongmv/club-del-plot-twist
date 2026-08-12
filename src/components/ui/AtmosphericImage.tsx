"use client";

import { useState } from "react";
import Image from "next/image";
import type { ImageAsset } from "@/lib/images";

const PLACEHOLDER_GRADIENT =
  "radial-gradient(circle at 80% 35%, color-mix(in srgb, var(--color-gold) 35%, transparent) 0%, transparent 60%), var(--color-ink)";

const TREATMENT_CLASS: Record<NonNullable<ImageAsset["treatment"]>, string> = {
  hero: "treat-hero",
  card: "treat-card",
  cover: "treat-cover",
  avatar: "treat-avatar",
  portrait: "treat-portrait",
  none: "",
};

type AtmosphericImageProps = {
  asset: ImageAsset;
  className?: string;
  sizes?: string;
};

export default function AtmosphericImage({
  asset,
  className = "",
  sizes,
}: AtmosphericImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={asset.alt}
        className={`absolute inset-0 ${className}`}
        style={{ background: PLACEHOLDER_GRADIENT }}
      />
    );
  }

  return (
    <Image
      src={asset.src}
      alt={asset.alt}
      fill
      sizes={sizes}
      className={`object-cover ${asset.treatment ? TREATMENT_CLASS[asset.treatment] : ""} ${className}`}
      style={asset.focal ? { objectPosition: asset.focal } : undefined}
      onError={() => setFailed(true)}
    />
  );
}
