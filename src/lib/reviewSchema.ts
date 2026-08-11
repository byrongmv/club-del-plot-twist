import { z } from "zod";

export const reviewFormSchema = z.object({
  displayName: z.string().trim().min(1, "Elige un nombre para mostrar"),
  mediaType: z.enum(["libro", "pelicula"], "Elige libro o película"),
  title: z.string().trim().min(1, "El título es obligatorio"),
  author: z.string().trim().min(1, "El autor o director es obligatorio"),
  adminRating: z.coerce
    .number()
    .int("La calificación debe ser un número entero")
    .min(1, "Elige de 1 a 5 estrellas")
    .max(5, "Elige de 1 a 5 estrellas"),
  reviewText: z.string().trim().min(1, "Escribe la reseña"),
});

export type ReviewFormInput = z.infer<typeof reviewFormSchema>;
export type MediaType = ReviewFormInput["mediaType"];

export const MAX_COVER_BYTES = 2 * 1024 * 1024;
export const ALLOWED_COVER_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type SaveReviewState = {
  error: string | null;
  fieldErrors?: Record<string, string>;
};
