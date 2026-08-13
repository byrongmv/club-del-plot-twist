"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import { Star } from "lucide-react";
import {
  reviewFormSchema,
  MAX_COVER_BYTES,
  ALLOWED_COVER_TYPES,
  type MediaType,
  type SaveReviewState,
} from "@/lib/reviewSchema";
import { compressCoverImage, formatBytes } from "@/lib/compressImage";

const initialState: SaveReviewState = { error: null };

const MAX_COVER_MB = MAX_COVER_BYTES / (1024 * 1024);
const ALLOWED_COVER_TYPES_LIST: readonly string[] = ALLOWED_COVER_TYPES;

// Mismo chequeo que validateCoverFile en el servidor (reviewStorage.ts),
// pero ANTES de enviar el formulario: Next.js corta el body de una Server
// Action bastante antes de que el archivo llegue a esa validación (ver
// next.config.ts) — sin esto, una portada grande rompía la página entera
// en vez de mostrar un error en el formulario.
function validateCoverClientSide(file: File): string | undefined {
  if (file.size > MAX_COVER_BYTES) {
    const actualMB = (file.size / (1024 * 1024)).toFixed(1);
    return `La portada pesa ${actualMB} MB y el máximo son ${MAX_COVER_MB} MB.`;
  }
  if (!ALLOWED_COVER_TYPES_LIST.includes(file.type)) {
    return "Usa JPG, PNG o WEBP.";
  }
  return undefined;
}

type FieldErrors = Record<string, string>;

type ReviewFormInitial = {
  displayName: string;
  mediaType: MediaType;
  title: string;
  author: string;
  adminRating: number;
  reviewText: string;
  coverUrl: string | null;
};

type ReviewFormProps = {
  mode: "create" | "edit";
  status?: "draft" | "published";
  action: (
    prevState: SaveReviewState,
    formData: FormData,
  ) => Promise<SaveReviewState>;
  initial?: ReviewFormInitial;
};

// Compartido entre /admin/nueva-resena y /admin/resena/[id]/editar — ver
// §3.3. Todos los campos de texto/select son controlados (no solo la
// portada y las estrellas): React 19 resetea los inputs no controlados de
// un <form action={...}> después de CADA envío, incluso si la acción
// devuelve un error en vez de redirigir. Sin esto, un fallo de red o de
// subida de portada borraría todo lo que Meli escribió — el mismo
// problema que §3.7 prohíbe explícitamente para el formulario de
// comentarios.
export default function ReviewForm({
  mode,
  status,
  action,
  initial,
}: ReviewFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  const [displayName, setDisplayName] = useState(initial?.displayName ?? "");
  const [mediaType, setMediaType] = useState<MediaType>(
    initial?.mediaType ?? "libro",
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [author, setAuthor] = useState(initial?.author ?? "");
  const [reviewText, setReviewText] = useState(initial?.reviewText ?? "");
  const [rating, setRating] = useState(initial?.adminRating ?? 0);
  const [hoverRating, setHoverRating] = useState(0);
  const [coverPreview, setCoverPreview] = useState<string | null>(
    initial?.coverUrl ?? null,
  );
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [compressionStatus, setCompressionStatus] = useState<
    "idle" | "compressing" | "done"
  >("idle");
  const [compressionInfo, setCompressionInfo] = useState<{
    original: string;
    compressed: string;
  } | null>(null);
  // Única fuente de verdad para el archivo a subir — NO el <input> nativo.
  // React resetea los inputs no controlados de un <form action={...}> tras
  // CADA envío, incluso uno que termina en error (ver comentario más abajo
  // en el componente): confirmado en vivo que esto pasa de forma
  // prácticamente inmediata al despachar la Action, antes incluso de que
  // el servidor responda. Un segundo intento (doble clic, un Enter
  // implícito, un primer intento que falla por otra razón) leía el
  // <input> ya vacío y mostraba "Sube una portada" aunque la vista previa
  // y "Lista: ..." — que sí son estado de React — seguían mostrando la
  // portada comprimida. Guardar el archivo en estado, igual que displayName
  // o title, hace que sobreviva ese reset — es lo mismo que motivó volver
  // controlados a los demás campos.
  const [coverFile, setCoverFile] = useState<File | null>(null);

  // En edición, la portada es opcional: solo se reemplaza si se elige un
  // archivo nuevo. En creación es obligatoria.
  const coverRequired = mode === "create";
  const errors: FieldErrors = { ...clientErrors, ...state.fieldErrors };
  const isCompressing = compressionStatus === "compressing";

  function setCoverError(message: string | undefined) {
    setClientErrors((prev) => {
      if (!message) {
        if (!("cover" in prev)) return prev;
        const rest = { ...prev };
        delete rest.cover;
        return rest;
      }
      return { ...prev, cover: message };
    });
  }

  async function handleCoverChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setCompressionInfo(null);

    if (!file) {
      setCoverFile(null);
      setCoverPreview(initial?.coverUrl ?? null);
      setCompressionStatus("idle");
      setCoverError(undefined);
      return;
    }

    setCoverPreview(URL.createObjectURL(file));
    setCompressionStatus("compressing");
    setCoverError(undefined);

    // La compresión es comodidad, no un requisito (§4.3): si falla —
    // formato raro, navegador sin createImageBitmap — se sigue con el
    // archivo ORIGINAL tal cual y que la validación de siempre decida,
    // en vez de dejar a alguien sin poder subir nada.
    let fileToUse = file;
    try {
      const result = await compressCoverImage(file);
      fileToUse = result.file;

      setCoverPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(result.file);
      });
      setCompressionInfo({
        original: formatBytes(result.originalBytes),
        compressed: formatBytes(result.compressedBytes),
      });
    } catch (err) {
      console.error("No se pudo comprimir la portada:", err);
    }

    // El archivo (comprimido, o el original si la compresión falló) queda
    // en estado — es lo único que validatedFormAction usa para decidir y
    // para armar el envío, nunca el <input> directamente.
    setCoverFile(fileToUse);
    setCompressionStatus("done");
    // Solo rechaza si, incluso comprimida, sigue pasándose del límite —
    // en la práctica casi nunca (§4.3).
    setCoverError(validateCoverClientSide(fileToUse));
  }

  // 🔴 NO usar onSubmit + event.preventDefault() para bloquear esto: cuando
  // <form action={fn}> recibe una función, React la corre en una Transition
  // aparte de onSubmit — son dos mecanismos independientes (react.dev,
  // referencia de <form>). preventDefault() solo cancela la recarga nativa
  // de página, NUNCA evita que la Action se dispare. Con eso, la validación
  // de portada "funcionaba" (mostraba el error) pero la Action se enviaba
  // igual por detrás — y para un archivo que excede el bodySizeLimit de
  // Next.js, esa llamada falla en el fetch interno de React sin tocar
  // `state`: nada visible cambia, exactamente el bug reportado ("no pasa
  // absolutamente nada"). La única forma real de impedir el envío es
  // envolver la Action misma y decidir ADENTRO si se llama a `formAction`.
  function validatedFormAction(formData: FormData) {
    const result = reviewFormSchema.safeParse({
      displayName,
      mediaType,
      title,
      author,
      adminRating: rating,
      reviewText,
    });

    const nextErrors: FieldErrors = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") nextErrors[field] = issue.message;
      }
    }

    // coverFile (estado), NUNCA formData.get("cover"): el <input> nativo ya
    // puede estar vacío para cuando esto corre — ver el comentario en la
    // declaración de coverFile más arriba.
    const cover = coverFile && coverFile.size > 0 ? coverFile : null;

    if (coverRequired && !cover) {
      nextErrors.cover = "Sube una portada.";
    } else if (cover) {
      // En edición la portada es opcional, pero si SÍ se eligió una nueva
      // (aquí o antes, en handleCoverChange) igual tiene que cumplir el
      // límite — no solo cuando es obligatoria.
      const coverError = validateCoverClientSide(cover);
      if (coverError) nextErrors.cover = coverError;
    }

    if (Object.keys(nextErrors).length > 0) {
      setClientErrors(nextErrors);
      return; // formAction NUNCA se llama — sin esto no hay bloqueo real.
    }

    setClientErrors({});
    // El <input> nativo puede estar desincronizado (mismo motivo de
    // arriba) — se fuerza el archivo correcto en el FormData antes de
    // enviarlo, así ambos botones (borrador y publicar) parten del mismo
    // FormData y del mismo archivo, tomado siempre de React.
    if (cover) {
      formData.set("cover", cover);
    }
    formAction(formData);
  }

  // El intent enviado es siempre el status destino ("draft" o
  // "published"); solo cambia la etiqueta del botón según el modo y el
  // estado actual (§3.3, botones según el estado).
  const draftLabel =
    mode === "create"
      ? "Guardar borrador"
      : status === "published"
        ? "Volver a borrador"
        : "Guardar cambios";
  const publishedLabel = status === "published" ? "Guardar cambios" : "Publicar";

  return (
    <form
      action={validatedFormAction}
      noValidate
      className="flex flex-col gap-12"
    >
      {/* Zona de metadatos + portada */}
      <div className="grid gap-8 sm:grid-cols-[160px_1fr] sm:gap-10">
        <div>
          <label className="text-xs tracking-wide text-sand uppercase">
            Portada
          </label>
          <label
            htmlFor="cover"
            className="mt-2 flex aspect-[2/3] w-full cursor-pointer items-center justify-center overflow-hidden rounded-soft border border-line bg-surface transition-colors duration-300 hover:border-gold/40"
          >
            {coverPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverPreview}
                alt="Vista previa de la portada"
                className="treat-cover h-full w-full object-cover"
              />
            ) : (
              <span className="px-3 text-center text-xs text-sand">
                Elegir imagen
              </span>
            )}
          </label>
          <input
            id="cover"
            name="cover"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleCoverChange}
            className="sr-only"
          />
          {mode === "edit" && (
            <p className="mt-2 text-[11px] text-sand">
              Se conserva la actual salvo que elijas otra.
            </p>
          )}
          {compressionStatus === "compressing" && (
            <p className="mt-2 text-xs text-sand">Optimizando imagen…</p>
          )}
          {compressionStatus === "done" && compressionInfo && !errors.cover && (
            <p className="mt-2 text-xs text-sand">
              Lista: {compressionInfo.original} → {compressionInfo.compressed}
            </p>
          )}
          {errors.cover && (
            <p className="mt-2 text-xs text-gold">{errors.cover}</p>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Field
            label="Nombre a mostrar"
            name="displayName"
            placeholder="Cómo quieres firmar esta reseña — tu alias o tu nombre"
            value={displayName}
            onChange={setDisplayName}
            error={errors.displayName}
          />

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label
                htmlFor="mediaType"
                className="text-xs tracking-wide text-sand uppercase"
              >
                Tipo
              </label>
              <select
                id="mediaType"
                name="mediaType"
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as MediaType)}
                className="mt-2 h-11 w-full rounded-soft border border-line bg-surface px-4 text-sm text-cream transition-colors duration-300 focus:border-gold/40 focus:outline-none"
              >
                <option value="libro">Libro</option>
                <option value="pelicula">Película</option>
              </select>
              {errors.mediaType && (
                <p className="mt-1 text-xs text-gold">{errors.mediaType}</p>
              )}
            </div>

            <div>
              <span className="text-xs tracking-wide text-sand uppercase">
                Tu calificación
              </span>
              <div
                className="mt-2 flex h-11 items-center gap-1"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((n) => {
                  const lit = (hoverRating || rating) >= n;
                  return (
                    <button
                      key={n}
                      type="button"
                      aria-label={`${n} estrella${n > 1 ? "s" : ""}`}
                      onMouseEnter={() => setHoverRating(n)}
                      onClick={() => setRating(n)}
                      className="p-0.5"
                    >
                      <Star
                        size={22}
                        className={
                          lit
                            ? "fill-gold text-gold transition-colors duration-300"
                            : "text-sand/30 transition-colors duration-300"
                        }
                      />
                    </button>
                  );
                })}
              </div>
              <input type="hidden" name="adminRating" value={rating || ""} />
              {errors.adminRating && (
                <p className="mt-1 text-xs text-gold">{errors.adminRating}</p>
              )}
            </div>
          </div>

          <Field
            label="Título de la obra"
            name="title"
            placeholder="El título tal como aparece en la portada"
            value={title}
            onChange={setTitle}
            error={errors.title}
          />
          <Field
            label="Autor o director"
            name="author"
            placeholder="Quién la escribió o la dirigió"
            value={author}
            onChange={setAuthor}
            error={errors.author}
          />
        </div>
      </div>

      <div className="border-t border-line" />

      {/* Zona principal: el texto de la reseña */}
      <div>
        <label
          htmlFor="reviewText"
          className="text-xs tracking-wide text-sand uppercase"
        >
          La reseña
        </label>
        <textarea
          id="reviewText"
          name="reviewText"
          placeholder="Empieza a escribir…"
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          className="mt-3 h-[60vh] min-h-[420px] w-full resize-y rounded-soft border border-line bg-surface px-6 py-6 font-display text-lg leading-relaxed text-cream transition-colors duration-300 placeholder:text-sand/60 focus:border-gold/40 focus:outline-none"
        />
        {errors.reviewText && (
          <p className="mt-2 text-xs text-gold">{errors.reviewText}</p>
        )}
      </div>

      {state.error && (
        <p className="rounded-soft border border-gold/30 bg-surface px-4 py-3 text-sm text-gold">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          name="intent"
          value="draft"
          disabled={isPending || isCompressing || Boolean(errors.cover)}
          className="rounded-soft border border-gold/30 px-6 py-3 text-sm text-cream transition-colors duration-300 hover:border-gold/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {draftLabel}
        </button>
        <button
          type="submit"
          name="intent"
          value="published"
          disabled={isPending || isCompressing || Boolean(errors.cover)}
          className="rounded-soft bg-parchment px-8 py-3 text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Guardando…" : publishedLabel}
        </button>
      </div>
      {errors.cover && (
        <p className="text-xs text-sand">
          No se puede guardar hasta corregir la portada (arriba).
        </p>
      )}
      {!errors.cover && isCompressing && (
        <p className="text-xs text-sand">
          Esperando a que termine de optimizarse la portada…
        </p>
      )}
    </form>
  );
}

function Field({
  label,
  name,
  placeholder,
  value,
  onChange,
  error,
}: {
  label: string;
  name: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="text-xs tracking-wide text-sand uppercase"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 h-11 w-full rounded-soft border border-line bg-surface px-4 text-sm text-cream placeholder:text-sand/60 transition-colors duration-300 focus:border-gold/40 focus:outline-none"
      />
      {error && <p className="mt-1 text-xs text-gold">{error}</p>}
    </div>
  );
}
