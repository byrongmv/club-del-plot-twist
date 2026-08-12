"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download } from "lucide-react";
import ExportCard, { type ExportCardData } from "./ExportCard";

const COPIED_MESSAGE_MS = 2500;

// Color real detrás de --color-ink (globals.css) — se lo pasamos a
// html-to-image explícitamente como red de seguridad, no porque bg-ink no
// alcance: si por lo que sea el motor de captura no resuelve la variable
// CSS a tiempo, esto evita un fondo transparente en el PNG.
const INK_HEX = "#120f0d";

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

      const { toPng, getFontEmbedCSS } = await import("html-to-image");

      // html-to-image internamente clona el nodo y, si no le pasas
      // fontEmbedCSS, escanea las @font-face del documento buscando cuáles
      // usa el CLON para empotrarlas — ese escaneo sobre el clon se cuelga
      // en este proyecto (ver nota abajo). Lo calculamos nosotros aquí,
      // sobre el nodo ORIGINAL (esto sí funciona y es rápido), y se lo
      // pasamos ya resuelto: mismo resultado — las fuentes quedan
      // empotradas igual — sin pasar por el paso que se cuelga.
      const fontEmbedCSS = await getFontEmbedCSS(cardRef.current);

      const dataUrl = await toPng(cardRef.current, {
        width: 1080,
        height: 1350,
        pixelRatio: 1,
        backgroundColor: INK_HEX,
        fontEmbedCSS,
      });

      const link = document.createElement("a");
      link.href = dataUrl;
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
