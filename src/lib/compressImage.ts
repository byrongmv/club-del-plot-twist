// Compresión de portadas en el navegador, antes de subir (§4.3): una foto
// de cámara o celular pesa 5-15 MB — muy por encima de MAX_COVER_BYTES
// (2 MB, reviewSchema.ts). En vez de obligar a redimensionar a mano, se
// comprime acá mismo. Es comodidad, no seguridad: el servidor sigue
// validando el archivo que realmente llega (reviewStorage.ts) exactamente
// igual que si esto no existiera — alguien puede saltarse el JS y mandar
// cualquier cosa.

export const COMPRESS_MAX_DIMENSION = 1200;
export const COMPRESS_QUALITY = 0.85;

export type CompressedImage = {
  file: File;
  originalBytes: number;
  compressedBytes: number;
};

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

async function encodeCanvas(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, quality),
  );
  if (!blob) {
    throw new Error("El navegador no pudo generar la imagen comprimida.");
  }
  return blob;
}

// createImageBitmap con imageOrientation: "from-image" (en vez de un <img>
// normal) decodifica Y aplica la rotación EXIF de la cámara en un solo paso
// nativo — dibujar directo en un canvas ignora ese tag, y una foto vertical
// tomada con el celular se subiría rotada.
export async function compressCoverImage(file: File): Promise<CompressedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });

  const scale = Math.min(
    1,
    COMPRESS_MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
  );
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible en este navegador.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  // Se pide WebP primero; si el navegador no sabe codificarlo, la spec de
  // <canvas> obliga a devolver PNG en su lugar en vez de fallar — por eso
  // se detecta por el blob.type REAL que vuelve, nunca asumiendo soporte, y
  // se cae a JPEG (mucho más liviano que PNG para una foto).
  let blob = await encodeCanvas(canvas, "image/webp", COMPRESS_QUALITY);
  if (blob.type !== "image/webp") {
    blob = await encodeCanvas(canvas, "image/jpeg", COMPRESS_QUALITY);
  }

  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  const baseName = file.name.replace(/\.[^./\\]+$/, "");
  const compressedFile = new File([blob], `${baseName}.${extension}`, {
    type: blob.type,
  });

  return {
    file: compressedFile,
    originalBytes: file.size,
    compressedBytes: compressedFile.size,
  };
}
