import Link from "next/link";
import { IMAGES } from "@/lib/images";
import type { ImageAsset } from "@/lib/images";

// Sin esto, Next prerenderiza esta página en build time: no hay request
// (ni por tanto nonce) en ese momento, así que el CSP con nonce de
// proxy.ts no podría inyectarse en sus scripts — quedaría bloqueada por
// script-src (§4.4). Esta página en concreto no tiene nada dinámico que
// mostrar; el costo es solo el de estático a dinámico, no una consulta de más.
export const dynamic = "force-dynamic";

function isImageAsset(
  value: ImageAsset | Record<string, ImageAsset>,
): value is ImageAsset {
  return typeof (value as ImageAsset).src === "string";
}

function collectCredits(): ImageAsset[] {
  const values = Object.values(IMAGES) as (
    | ImageAsset
    | Record<string, ImageAsset>
  )[];
  const credits: ImageAsset[] = [];
  for (const value of values) {
    const assets = isImageAsset(value) ? [value] : Object.values(value);
    for (const asset of assets) {
      if (asset.credit) credits.push(asset);
    }
  }
  return credits;
}

export default function CreditosPage() {
  const credits = collectCredits();

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <Link
        href="/"
        className="text-sm text-sand transition-colors duration-300 hover:text-cream"
      >
        ← Volver
      </Link>

      <h1 className="mt-6 font-display text-3xl text-cream">
        Créditos de imágenes
      </h1>
      <p className="mt-2 text-sm text-sand">
        Las fotografías de esta página provienen de Wikimedia Commons y Open
        Library. Se listan aquí junto a su autor y licencia, como exigen las
        licencias Creative Commons.
      </p>

      <ul className="mt-10 flex flex-col gap-4">
        {credits.map((asset) => (
          <li
            key={asset.src}
            className="rounded-card border border-line bg-surface p-5"
          >
            <p className="text-sm text-cream">{asset.alt}</p>
            {asset.creditUrl ? (
              <a
                href={asset.creditUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block text-xs text-sand transition-colors duration-300 hover:text-gold"
              >
                {asset.credit} ↗
              </a>
            ) : (
              <p className="mt-1 text-xs text-sand">{asset.credit}</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
