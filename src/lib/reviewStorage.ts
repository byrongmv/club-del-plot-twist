import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_COVER_BYTES, ALLOWED_COVER_TYPES } from "@/lib/reviewSchema";

const ALLOWED_COVER_TYPES_LIST: readonly string[] = ALLOWED_COVER_TYPES;

export function validateCoverFile(cover: File): string | null {
  if (cover.size > MAX_COVER_BYTES) return "El límite es 2 MB.";
  if (!ALLOWED_COVER_TYPES_LIST.includes(cover.type)) {
    return "Usa JPG, PNG o WEBP.";
  }
  return null;
}

export async function uploadCover(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  cover: File,
): Promise<{ url: string; error?: undefined } | { url?: undefined; error: string }> {
  const extension = cover.type === "image/jpeg" ? "jpg" : cover.type.split("/")[1];
  const objectPath = `${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("covers")
    .upload(objectPath, cover, { contentType: cover.type });

  if (uploadError) return { error: uploadError.message };

  const { data } = supabase.storage.from("covers").getPublicUrl(objectPath);
  return { url: data.publicUrl };
}
