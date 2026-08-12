import { createClient } from "@/lib/supabase/server";
import type { MediaType, Review } from "@/lib/types";

export type ReviewSort = "recientes" | "calificacion" | "comentarios";

const PAGE_SIZE = 12;

function toReview(row: {
  slug: string;
  title: string;
  author: string | null;
  media_type: string;
  admin_rating: number | null;
  cover_image_url: string | null;
}): Review {
  return {
    slug: row.slug,
    title: row.title,
    author: row.author ?? "",
    mediaType: row.media_type as MediaType,
    rating: row.admin_rating ?? 0,
    cover: {
      src: row.cover_image_url ?? "",
      alt: `Portada de ${row.title}`,
      treatment: "cover",
    },
  };
}

// Fuente compartida para todas las páginas de navegación (/resenas, /libros,
// /peliculas, /recomendaciones): siempre filtra por status='published' de
// forma explícita, sin importar quién esté mirando — estas son páginas
// públicas de exploración, no el panel de admin, así que ni Meli debería
// ver sus propios borradores mezclados aquí (RLS ya lo bloquearía para
// cualquier otra persona, pero esta es la regla de producto, no solo de
// seguridad).
//
// El volumen esperado de este proyecto (personal, de una sola autora) es
// chico — traer todas las filas que matchean el filtro y ordenar/paginar
// en JS es más simple que pelear con PostgREST para "más comentadas" (ese
// dato vive en la vista review_stats, sin relación declarada hacia
// reviews que permita el embedding automático de Supabase).
export async function getPublishedReviews({
  mediaType,
  sort = "recientes",
  onlyFiveStars = false,
  page = 1,
}: {
  mediaType?: MediaType;
  sort?: ReviewSort;
  onlyFiveStars?: boolean;
  page?: number;
} = {}): Promise<{ reviews: Review[]; totalPages: number; page: number }> {
  const supabase = await createClient();

  let query = supabase
    .from("reviews")
    .select(
      "id, slug, title, author, media_type, admin_rating, cover_image_url, published_at",
    )
    .eq("status", "published");

  if (mediaType) query = query.eq("media_type", mediaType);
  if (onlyFiveStars) query = query.eq("admin_rating", 5);

  const { data: rows } = await query;
  const allRows = rows ?? [];

  let commentCounts = new Map<string, number>();
  if (sort === "comentarios") {
    const { data: stats } = await supabase
      .from("review_stats")
      .select("review_id, comment_count");
    commentCounts = new Map(
      (stats ?? []).map((s) => [s.review_id, s.comment_count ?? 0]),
    );
  }

  const sorted = [...allRows].sort((a, b) => {
    if (sort === "calificacion") {
      return (b.admin_rating ?? 0) - (a.admin_rating ?? 0);
    }
    if (sort === "comentarios") {
      return (commentCounts.get(b.id) ?? 0) - (commentCounts.get(a.id) ?? 0);
    }
    return (
      new Date(b.published_at ?? 0).getTime() -
      new Date(a.published_at ?? 0).getTime()
    );
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageRows = sorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return {
    reviews: pageRows.map(toReview),
    totalPages,
    page: safePage,
  };
}
