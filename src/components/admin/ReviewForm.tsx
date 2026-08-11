"use client";

import { useActionState, useState, type ChangeEvent, type FormEvent } from "react";
import { Star } from "lucide-react";
import {
  reviewFormSchema,
  type MediaType,
  type SaveReviewState,
} from "@/lib/reviewSchema";

const initialState: SaveReviewState = { error: null };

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

  // En edición, la portada es opcional: solo se reemplaza si se elige un
  // archivo nuevo. En creación es obligatoria.
  const coverRequired = mode === "create";
  const errors: FieldErrors = { ...clientErrors, ...state.fieldErrors };

  function handleCoverChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setCoverPreview(file ? URL.createObjectURL(file) : (initial?.coverUrl ?? null));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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

    if (coverRequired) {
      const cover = new FormData(event.currentTarget).get("cover");
      if (!(cover instanceof File) || cover.size === 0) {
        nextErrors.cover = "Sube una portada.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      event.preventDefault();
      setClientErrors(nextErrors);
      return;
    }
    setClientErrors({});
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
      action={formAction}
      onSubmit={handleSubmit}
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
          disabled={isPending}
          className="rounded-soft border border-gold/30 px-6 py-3 text-sm text-cream transition-colors duration-300 hover:border-gold/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {draftLabel}
        </button>
        <button
          type="submit"
          name="intent"
          value="published"
          disabled={isPending}
          className="rounded-soft bg-parchment px-8 py-3 text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Guardando…" : publishedLabel}
        </button>
      </div>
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
