"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { MediaType } from "@/lib/types";

// Mismo límite que "no se envíe si está vacío": un término de 1 carácter
// no filtra casi nada y solo genera ruido en el desplegable. El máximo es
// una red de seguridad, no una restricción real — nadie busca con 80+
// caracteres de buena fe.
const searchTermSchema = z.string().trim().min(2).max(80);

export type SearchResult = {
  slug: string;
  title: string;
  author: string;
  mediaType: MediaType;
  coverUrl: string | null;
};

// El término llega tal cual como parámetro tipado a la función SQL
// (search_published_reviews) — nunca se concatena en una consulta armada
// a mano acá ni en el servidor de Postgres (ver 0006_search_reviews.sql).
export async function searchReviews(rawTerm: string): Promise<SearchResult[]> {
  const parsed = searchTermSchema.safeParse(rawTerm);
  if (!parsed.success) return [];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_published_reviews", {
    search_term: parsed.data,
  });

  if (error || !data) return [];

  type SearchRow = {
    slug: string;
    title: string;
    author: string | null;
    media_type: string;
    cover_image_url: string | null;
  };

  return (data as SearchRow[]).map((row) => ({
    slug: row.slug,
    title: row.title,
    author: row.author ?? "",
    mediaType: row.media_type as MediaType,
    coverUrl: row.cover_image_url,
  }));
}
