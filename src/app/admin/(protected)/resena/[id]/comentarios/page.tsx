import Link from "next/link";
import { notFound } from "next/navigation";
import CommenterRatings from "@/components/CommenterRatings";
import { createClient } from "@/lib/supabase/server";
import { idSchema, commentFilterSchema } from "@/lib/paramsSchema";
import { toggleCommentHidden, deleteComment } from "./actions";
import DeleteCommentButton from "./DeleteCommentButton";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ estado?: string }>;
};

const DATE_FORMATTER = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const FILTERS = [
  { value: "todos", label: "Todos" },
  { value: "visibles", label: "Visibles" },
  { value: "ocultos", label: "Ocultos" },
] as const;

// Forma de retorno de get_comments_with_scores (0007_restrict_sensitive_columns.sql)
// — nunca trae voter_token, solo los scores ya correlacionados.
type CommentWithScores = {
  id: string;
  alias: string;
  content: string;
  is_hidden: boolean;
  created_at: string;
  movie_score: number | null;
  review_score: number | null;
};

export default async function AdminCommentsPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { estado } = await searchParams;

  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) notFound();
  const reviewId = parsedId.data;

  const filter = commentFilterSchema.parse(estado);

  const supabase = await createClient();

  const [{ data: review }, { data: commentsRaw }] = await Promise.all([
    supabase
      .from("reviews")
      .select("id, slug, title, media_type")
      .eq("id", reviewId)
      .single(),
    // RPC en vez de un SELECT directo con voter_token (§3.8,
    // 0007_restrict_sensitive_columns.sql): esa columna ya no es legible
    // por REST. get_comments_with_scores ya replica is_admin() adentro —
    // trae también los ocultos para quien esté autenticada como admin, a
    // propósito, es la razón de ser de esta página.
    supabase.rpc("get_comments_with_scores", { p_review_id: reviewId }),
  ]);

  if (!review) {
    notFound();
  }

  const mediaType = review.media_type as "libro" | "pelicula";

  // La función devuelve ascendente (más viejo primero) para que
  // resena/[slug]/page.tsx la use tal cual — este panel siempre mostró
  // los más recientes arriba, así que se invierte acá.
  const allComments = ((commentsRaw as CommentWithScores[] | null) ?? [])
    .slice()
    .reverse();
  const hiddenCount = allComments.filter((c) => c.is_hidden).length;
  const filtered = allComments.filter((c) => {
    if (filter === "visibles") return !c.is_hidden;
    if (filter === "ocultos") return c.is_hidden;
    return true;
  });

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link
        href="/admin"
        className="text-xs text-sand transition-colors duration-300 hover:text-gold"
      >
        ← Volver al panel
      </Link>

      <p className="mt-6 text-xs tracking-[0.3em] text-sand uppercase">
        Moderación de comentarios
      </p>
      <h1 className="mt-3 font-display text-3xl text-cream">
        {review.title}
      </h1>
      <p className="mt-2 text-sm text-sand">
        {allComments.length} comentario{allComments.length === 1 ? "" : "s"}
        {hiddenCount > 0
          ? ` · ${hiddenCount} oculto${hiddenCount === 1 ? "" : "s"}`
          : ""}
      </p>

      <div className="mt-8 flex gap-2">
        {FILTERS.map((option) => (
          <Link
            key={option.value}
            href={
              option.value === "todos"
                ? `/admin/resena/${reviewId}/comentarios`
                : `/admin/resena/${reviewId}/comentarios?estado=${option.value}`
            }
            className={
              filter === option.value
                ? "rounded-soft border border-gold/40 px-4 py-2 text-xs tracking-wide text-gold uppercase"
                : "rounded-soft border border-line px-4 py-2 text-xs tracking-wide text-sand uppercase transition-colors duration-300 hover:border-gold/40"
            }
          >
            {option.label}
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-col">
        {filtered.length > 0 ? (
          filtered.map((comment) => {
            const workScore = comment.movie_score;
            const reviewScore = comment.review_score;

            return (
              <div
                key={comment.id}
                className="border-t border-line py-6 first:border-t-0 first:pt-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-sm text-cream">{comment.alias}</p>
                    <CommenterRatings
                      mediaType={mediaType}
                      workScore={workScore}
                      reviewScore={reviewScore}
                    />
                    <span
                      className={
                        comment.is_hidden
                          ? "rounded border border-gold/40 px-2 py-0.5 text-[10px] tracking-wide text-gold uppercase"
                          : "rounded border border-line px-2 py-0.5 text-[10px] tracking-wide text-sand uppercase"
                      }
                    >
                      {comment.is_hidden ? "Oculto" : "Visible"}
                    </span>
                  </div>
                  <p className="shrink-0 text-xs text-sand">
                    {DATE_FORMATTER.format(new Date(comment.created_at))}
                  </p>
                </div>

                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-sand">
                  {comment.content}
                </p>

                <div className="mt-3 flex items-center gap-5">
                  <form
                    action={toggleCommentHidden.bind(
                      null,
                      comment.id,
                      comment.is_hidden,
                      id,
                      review.slug,
                    )}
                  >
                    <button
                      type="submit"
                      className="text-xs text-sand transition-colors duration-300 hover:text-gold"
                    >
                      {comment.is_hidden ? "Mostrar" : "Ocultar"}
                    </button>
                  </form>
                  <DeleteCommentButton
                    action={deleteComment.bind(null, comment.id, id, review.slug)}
                  />
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-sm text-sand">
            No hay comentarios{filter !== "todos" ? ` ${filter}` : ""}.
          </p>
        )}
      </div>
    </div>
  );
}
