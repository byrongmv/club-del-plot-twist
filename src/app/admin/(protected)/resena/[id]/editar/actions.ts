"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { reviewFormSchema, type SaveReviewState } from "@/lib/reviewSchema";
import { validateCoverFile, uploadCover } from "@/lib/reviewStorage";
import { idSchema } from "@/lib/paramsSchema";
import { coverUploadPerHourLimit } from "@/lib/rateLimit";

export async function updateReview(
  reviewId: string,
  _prevState: SaveReviewState,
  formData: FormData,
): Promise<SaveReviewState> {
  // §4.5: reviewId llega como argumento de una server action — un
  // atacante que invoque el endpoint directamente podría mandar cualquier
  // string. RLS (reviews_update_admin_only) ya lo protege de fondo, pero
  // esto corta temprano con un mensaje claro en vez de un error genérico
  // de PostgREST.
  const parsedReviewId = idSchema.safeParse(reviewId);
  if (!parsedReviewId.success) {
    return { error: "Identificador de reseña inválido." };
  }

  const status = formData.get("intent") === "published" ? "published" : "draft";

  const parsed = reviewFormSchema.safeParse({
    displayName: formData.get("displayName"),
    mediaType: formData.get("mediaType"),
    title: formData.get("title"),
    author: formData.get("author"),
    adminRating: formData.get("adminRating"),
    reviewText: formData.get("reviewText"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string") fieldErrors[field] = issue.message;
    }
    return { error: "Revisa los campos marcados.", fieldErrors };
  }

  const supabase = await createClient();

  const values: Record<string, unknown> = {
    display_name: parsed.data.displayName,
    media_type: parsed.data.mediaType,
    title: parsed.data.title,
    author: parsed.data.author,
    admin_rating: parsed.data.adminRating,
    review_text: parsed.data.reviewText,
    status,
  };

  if (status === "published") {
    // Publicar por primera vez fija published_at. Si ya estaba publicada
    // (se está guardando de nuevo desde ese estado) no se vuelve a tocar.
    const { data: current } = await supabase
      .from("reviews")
      .select("published_at")
      .eq("id", parsedReviewId.data)
      .single();

    if (!current?.published_at) {
      values.published_at = new Date().toISOString();
    }
  }
  // "Volver a borrador" deja published_at como está — se conserva como
  // registro de cuándo se publicó por última vez, no se borra.

  const cover = formData.get("cover");
  if (cover instanceof File && cover.size > 0) {
    const coverValidationError = validateCoverFile(cover);
    if (coverValidationError) {
      return {
        error: "Formato de portada no permitido.",
        fieldErrors: { cover: coverValidationError },
      };
    }

    // §4.4: 10/hora por admin — por user.id, no por IP. Solo se pide la
    // sesión acá, cuando de verdad hay una portada nueva que subir; el
    // resto del guardado no la necesitaba antes y sigue sin necesitarla.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { error: "Tu sesión expiró. Vuelve a entrar y reintenta." };
    }
    const { success: withinUploadLimit } =
      await coverUploadPerHourLimit().limit(user.id);
    if (!withinUploadLimit) {
      return {
        error: "Subiste demasiadas portadas por ahora. Espera un poco y reintenta.",
      };
    }

    const uploaded = await uploadCover(supabase, cover);
    if ("error" in uploaded) {
      return { error: `No se pudo subir la portada: ${uploaded.error}` };
    }
    values.cover_image_url = uploaded.url;
  }
  // Si no se eligió portada nueva, cover_image_url no se toca — se
  // conserva la actual.

  // Esto es un UPDATE sobre la fila existente, nunca un DELETE+INSERT: la
  // FK review_id de `ratings` y `comments` sigue apuntando a la misma fila
  // y nada se resetea (§ Decisiones abiertas de CLAUDE.md). updated_at lo
  // pone solo el trigger de 0001_schema.sql, no hace falta setearlo aquí.
  const { error } = await supabase
    .from("reviews")
    .update(values)
    .eq("id", parsedReviewId.data);

  if (error) {
    return { error: `No se pudo guardar: ${error.message}` };
  }

  redirect("/admin");
}

export type DeleteReviewState = { error: string | null };

export async function deleteReview(
  reviewId: string,
  _prevState: DeleteReviewState,
): Promise<DeleteReviewState> {
  const parsedReviewId = idSchema.safeParse(reviewId);
  if (!parsedReviewId.success) {
    return { error: "Identificador de reseña inválido." };
  }

  const supabase = await createClient();

  // ratings y comments tienen ON DELETE CASCADE hacia reviews (0001_schema.sql)
  // — esto se lleva sus calificaciones y comentarios con ella. La
  // advertencia va en la UI de confirmación (DeleteReviewButton.tsx), no
  // aquí: para cuando este código corre, ya se confirmó.
  const { error } = await supabase
    .from("reviews")
    .delete()
    .eq("id", parsedReviewId.data);

  if (error) {
    return { error: `No se pudo eliminar: ${error.message}` };
  }

  redirect("/admin");
}
