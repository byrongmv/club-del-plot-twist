"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/paramsSchema";

// Protegido por la policy comments_update_admin_only (§4.2): si quien
// llama esto no es is_admin(), RLS simplemente no actualiza ninguna fila.
// Esta ruta entera ya está detrás del guard de (protected)/layout.tsx, así
// que esto es defensa en profundidad, no la única barrera. La validación
// de commentId (§4.5) es la misma idea: corta temprano con un mensaje
// claro en vez de un error genérico de PostgREST si alguien invoca esta
// server action directamente con un valor inventado.
export async function toggleCommentHidden(
  commentId: string,
  currentlyHidden: boolean,
  reviewId: string,
  slug: string,
) {
  const parsedCommentId = idSchema.safeParse(commentId);
  if (!parsedCommentId.success) {
    throw new Error("Identificador de comentario inválido.");
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("comments")
    .update({ is_hidden: !currentlyHidden })
    .eq("id", parsedCommentId.data);

  if (error) {
    throw new Error(`No se pudo actualizar el comentario: ${error.message}`);
  }

  revalidatePath(`/admin/resena/${reviewId}/comentarios`);
  revalidatePath(`/resena/${slug}`);
}

export type DeleteCommentState = { error: string | null };

export async function deleteComment(
  commentId: string,
  reviewId: string,
  slug: string,
  _prevState: DeleteCommentState,
): Promise<DeleteCommentState> {
  const parsedCommentId = idSchema.safeParse(commentId);
  if (!parsedCommentId.success) {
    return { error: "Identificador de comentario inválido." };
  }

  const supabase = await createClient();

  // comments_delete_admin_only (§4.2): mismo razonamiento que arriba. La
  // confirmación ("¿eliminar para siempre?") vive en DeleteCommentButton —
  // para cuando este código corre, ya se confirmó.
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", parsedCommentId.data);

  if (error) {
    return { error: `No se pudo eliminar: ${error.message}` };
  }

  revalidatePath(`/admin/resena/${reviewId}/comentarios`);
  revalidatePath(`/resena/${slug}`);
  return { error: null };
}
