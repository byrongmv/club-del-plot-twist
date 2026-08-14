"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { reviewFormSchema, type SaveReviewState } from "@/lib/reviewSchema";
import { validateCoverFile, uploadCover } from "@/lib/reviewStorage";
import { slugify, randomSlugSuffix } from "@/lib/slug";
import { coverUploadPerHourLimit } from "@/lib/rateLimit";

export async function saveReview(
  _prevState: SaveReviewState,
  formData: FormData,
): Promise<SaveReviewState> {
  const status = formData.get("intent") === "published" ? "published" : "draft";

  // El texto de la reseña de Meli NO pasa por el filtro de moderación
  // (§3.7): ese filtro es exclusivamente para comentarios de visitantes.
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

  const cover = formData.get("cover");

  if (!(cover instanceof File) || cover.size === 0) {
    return {
      error: "Falta la portada.",
      fieldErrors: { cover: "Sube una portada." },
    };
  }
  const coverValidationError = validateCoverFile(cover);
  if (coverValidationError) {
    return {
      error: "Formato de portada no permitido.",
      fieldErrors: { cover: coverValidationError },
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // No debería pasar — esta ruta ya está protegida por el proxy y el
    // layout de (protected). Si pasa, la sesión expiró a mitad de camino.
    return { error: "Tu sesión expiró. Vuelve a entrar y reintenta." };
  }

  // §4.4: 10/hora por admin — por user.id, no por IP, porque el límite es
  // sobre la cuenta, no sobre la red desde la que sube.
  const { success: withinUploadLimit } = await coverUploadPerHourLimit().limit(
    user.id,
  );
  if (!withinUploadLimit) {
    return {
      error: "Subiste demasiadas portadas por ahora. Espera un poco y reintenta.",
    };
  }

  const uploaded = await uploadCover(supabase, cover);
  if ("error" in uploaded) {
    return { error: `No se pudo subir la portada: ${uploaded.error}` };
  }

  const baseValues = {
    admin_id: user.id,
    display_name: parsed.data.displayName,
    media_type: parsed.data.mediaType,
    title: parsed.data.title,
    author: parsed.data.author,
    admin_rating: parsed.data.adminRating,
    review_text: parsed.data.reviewText,
    cover_image_url: uploaded.url,
    status,
    published_at: status === "published" ? new Date().toISOString() : null,
  };

  const baseSlug = slugify(parsed.data.title) || "resena";
  let slug = baseSlug;
  let lastError: { code?: string; message: string } | null = null;

  // El slug es UNIQUE en la base (§3.2). Si choca, se reintenta con un
  // sufijo corto aleatorio en vez de precomprobar con un SELECT aparte,
  // que sería una condición de carrera entre dos publicaciones a la vez.
  for (let attempt = 0; attempt < 5; attempt++) {
    const { error } = await supabase
      .from("reviews")
      .insert({ ...baseValues, slug });

    if (!error) {
      lastError = null;
      break;
    }

    lastError = error;
    if (error.code !== "23505") break;
    slug = `${baseSlug}-${randomSlugSuffix()}`;
  }

  if (lastError) {
    return { error: `No se pudo guardar la reseña: ${lastError.message}` };
  }

  redirect("/admin");
}
