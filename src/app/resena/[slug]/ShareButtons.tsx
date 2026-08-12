"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download } from "lucide-react";
import ExportCard, { type ExportCardData } from "./ExportCard";

const COPIED_MESSAGE_MS = 2500;
const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;

// Color real detrás de --color-ink (globals.css) — se lo pasamos al canvas
// explícitamente como red de seguridad, no porque bg-ink no alcance: si por
// lo que sea el motor de captura no resuelve la variable CSS a tiempo, esto
// evita un fondo transparente en el PNG.
const INK_HEX = "#120f0d";

// html-to-image intenta re-empotrar cualquier <img> cuyo src no sea ya un
// data: URI: la vuelve a pedir, la convierte a data URL y se la reasigna al
// <img> CLONADO. La misma idea se usa abajo con las fuentes (fontEmbedCSS):
// adelantarnos y dejar el <img> ORIGINAL ya en formato data: antes de que
// html-to-image lo clone, para que no tenga nada que re-procesar.
async function toDataUrl(url: string): Promise<string> {
  const response = await fetch(url, { mode: "cors" });
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });
}

// html-to-image trae su propio toPng, pero su createImage() interno hace
// `img.onload` → `img.decode()` → recién ahí resuelve. Si decode() rechaza
// (confirmado con una portada apaisada real de esta app — no con todas,
// parece depender del tamaño del SVG final), esa promesa no encadena ningún
// catch: ni resuelve ni rechaza nunca, y toPng() se cuelga para siempre sin
// error. toSvg() sí es confiable (no pasa por decode()), así que se arma el
// PNG a mano encima de eso: cargar la imagen con el onload de toda la vida
// (sin decode) y dibujarla en un canvas.
async function svgDataUrlToPngDataUrl(
  svgDataUrl: string,
  width: number,
  height: number,
): Promise<string> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("No se pudo rasterizar la tarjeta"));
    img.src = svgDataUrl;
  });

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");
  ctx.fillStyle = INK_HEX;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/png");
}

export default function ShareButtons({
  slug,
  cardData,
}: {
  slug: string;
  cardData: ExportCardData;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [downloadState, setDownloadState] = useState<
    "idle" | "generating" | "error"
  >("idle");
  const copiedTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cardRef = useRef<HTMLDivElement>(null);
  // La portada (si hay) se monta fuera de pantalla desde el primer render,
  // así que normalmente ya terminó de cargar mucho antes de que alguien
  // pulse "Descargar" — coverReadyRef empieza en true cuando no hay
  // portada, y onCoverSettled lo marca true apenas resuelve (carga o
  // falla) sin importar si eso pasa antes o después del clic.
  const coverReadyRef = useRef(!cardData.coverUrl);
  const coverSettledResolveRef = useRef<(() => void) | null>(null);

  function handleCoverSettled() {
    coverReadyRef.current = true;
    coverSettledResolveRef.current?.();
    coverSettledResolveRef.current = null;
  }

  useEffect(() => {
    return () => clearTimeout(copiedTimeoutRef.current);
  }, []);

  async function handleCopyLink() {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      clearTimeout(copiedTimeoutRef.current);
      copiedTimeoutRef.current = setTimeout(
        () => setCopied(false),
        COPIED_MESSAGE_MS,
      );
    } catch {
      setCopyError("No se pudo copiar. Copia el enlace manualmente.");
    }
  }

  async function handleDownload() {
    if (!cardRef.current) return;
    setDownloadState("generating");

    try {
      // Esperar la portada antes de capturar — casi siempre ya se cargó
      // (el <img> lleva rato montado fuera de pantalla), así que esto
      // suele resolverse al instante.
      if (!coverReadyRef.current) {
        await new Promise<void>((resolve) => {
          coverSettledResolveRef.current = resolve;
        });
      }

      // §2.3 / §3.5: sin esperar las fuentes, html-to-image puede capturar
      // con la fuente de sistema en vez de Playfair/Inter.
      await document.fonts.ready;

      // Adelanta la portada a data: URI (ver nota arriba) antes de que
      // html-to-image clone el nodo.
      const coverImg = cardRef.current.querySelector("img");
      if (coverImg && !coverImg.src.startsWith("data:")) {
        try {
          coverImg.src = await toDataUrl(coverImg.src);
        } catch {
          // Se deja la URL normal — html-to-image intentará empotrarla
          // por su cuenta como respaldo.
        }
      }

      const { toSvg, getFontEmbedCSS } = await import("html-to-image");

      // html-to-image internamente clona el nodo y, si no le pasas
      // fontEmbedCSS, escanea las @font-face del documento buscando cuáles
      // usa el CLON para empotrarlas — ese escaneo sobre el clon se cuelga
      // en este proyecto. Se calcula aquí sobre el nodo ORIGINAL (esto sí
      // funciona y es rápido) y se pasa ya resuelto: mismo resultado, sin
      // pasar por el paso que se cuelga.
      const fontEmbedCSS = await getFontEmbedCSS(cardRef.current);

      const svgDataUrl = await toSvg(cardRef.current, {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        backgroundColor: INK_HEX,
        fontEmbedCSS,
      });

      const pngDataUrl = await svgDataUrlToPngDataUrl(
        svgDataUrl,
        CARD_WIDTH,
        CARD_HEIGHT,
      );

      const link = document.createElement("a");
      link.href = pngDataUrl;
      link.download = `${slug}.png`;
      link.click();

      setDownloadState("idle");
    } catch {
      setDownloadState("error");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={handleCopyLink}
          className="border-line text-sand hover:border-gold/40 hover:text-gold flex items-center gap-2 rounded-soft border px-4 py-2 text-xs tracking-wide uppercase transition-colors duration-300"
        >
          <Copy size={14} />
          {copied ? "Enlace copiado ✦" : "Copiar enlace"}
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={downloadState === "generating"}
          className="border-line text-sand hover:border-gold/40 hover:text-gold flex items-center gap-2 rounded-soft border px-4 py-2 text-xs tracking-wide uppercase transition-colors duration-300 disabled:cursor-wait disabled:opacity-60"
        >
          <Download size={14} />
          {downloadState === "generating" ? "Generando…" : "Descargar imagen"}
        </button>
      </div>

      {copyError && <p className="text-gold mt-2 text-xs">{copyError}</p>}
      {downloadState === "error" && (
        <p className="text-gold mt-2 text-xs">
          No se pudo generar la imagen. Intenta de nuevo.
        </p>
      )}

      {/* Tarjeta de exportación: fuera de pantalla pero renderizada de
          verdad (no display:none) para que html-to-image tenga un layout
          real que capturar. cardRef va en ExportCard, NUNCA en este
          wrapper — ver el comentario en ExportCard sobre por qué. */}
      <div style={{ position: "fixed", top: 0, left: -10000 }} aria-hidden>
        <ExportCard
          ref={cardRef}
          data={cardData}
          onCoverSettled={handleCoverSettled}
        />
      </div>
    </div>
  );
}
