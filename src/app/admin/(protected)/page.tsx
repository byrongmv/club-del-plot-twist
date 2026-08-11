import Link from "next/link";
import { ADMIN_DISPLAY_NAME } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../actions";

export default async function AdminPanelPage() {
  const supabase = await createClient();
  const [{ data: reviews }, { data: allComments }] = await Promise.all([
    supabase
      .from("reviews")
      .select("id, title, media_type, status, created_at")
      .order("created_at", { ascending: false }),
    // is_admin() (§4.2) trae también los ocultos — el conteo de aquí debe
    // reflejar todo lo que hay que moderar, no solo lo público.
    supabase.from("comments").select("review_id"),
  ]);

  const commentCountByReview = new Map<string, number>();
  for (const comment of allComments ?? []) {
    commentCountByReview.set(
      comment.review_id,
      (commentCountByReview.get(comment.review_id) ?? 0) + 1,
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-xs tracking-[0.3em] text-sand uppercase">
            Panel de administración
          </p>
          <h1 className="mt-3 font-display text-3xl text-cream">
            Bienvenida, {ADMIN_DISPLAY_NAME}
          </h1>
        </div>

        <form action={logout}>
          <button
            type="submit"
            className="rounded-soft border border-line px-5 py-2.5 text-sm text-cream transition-colors duration-300 hover:border-gold/40"
          >
            Cerrar sesión
          </button>
        </form>
      </div>

      <div className="mt-12 flex items-center justify-between">
        <h2 className="font-display text-xl text-cream">Reseñas</h2>
        <Link
          href="/admin/nueva-resena"
          className="rounded-soft bg-parchment px-5 py-2.5 text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)]"
        >
          Nueva reseña ✦
        </Link>
      </div>

      <ul className="mt-6 flex flex-col gap-3">
        {reviews && reviews.length > 0 ? (
          reviews.map((review) => (
            <li
              key={review.id}
              className="flex items-center justify-between rounded-card border border-line bg-surface px-6 py-4"
            >
              <div>
                <p className="text-sm text-cream">{review.title}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-xs text-sand">
                    {review.media_type === "libro" ? "Libro" : "Película"}
                  </span>
                  <span
                    className={
                      review.status === "published"
                        ? "rounded border border-gold/40 px-2 py-0.5 text-[10px] tracking-wide text-gold uppercase"
                        : "rounded border border-line px-2 py-0.5 text-[10px] tracking-wide text-sand uppercase"
                    }
                  >
                    {review.status === "published" ? "Publicada" : "Borrador"}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <Link
                  href={`/admin/resena/${review.id}/editar`}
                  className="text-sm text-sand transition-colors duration-300 hover:text-gold"
                >
                  Editar →
                </Link>
                <Link
                  href={`/admin/resena/${review.id}/comentarios`}
                  className="text-xs text-sand transition-colors duration-300 hover:text-gold"
                >
                  {commentCountByReview.get(review.id) ?? 0} comentario
                  {(commentCountByReview.get(review.id) ?? 0) === 1 ? "" : "s"} →
                </Link>
              </div>
            </li>
          ))
        ) : (
          <li className="rounded-card border border-line bg-surface px-6 py-10 text-center text-sm text-sand">
            Todavía no hay reseñas. Empieza con &ldquo;Nueva reseña&rdquo;.
          </li>
        )}
      </ul>
    </div>
  );
}
