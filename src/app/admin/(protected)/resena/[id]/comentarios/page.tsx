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

  const [{ data: review }, { data: comments }, { data: ratings }] =
    await Promise.all([
      supabase
        .from("reviews")
        .select("id, slug, title, media_type")
        .eq("id", reviewId)
        .single(),
      // is_admin() (comments_select_visible_or_admin, §4.2) trae también
      // los ocultos — a propósito, es la razón de ser de esta página.
      supabase
        .from("comments")
        .select("id, alias, content, is_hidden, created_at, voter_token")
        .eq("review_id", reviewId)
        .order("created_at", { ascending: false }),
      supabase
        .from("ratings")
        .select("voter_token, target_type, score")
        .eq("review_id", reviewId),
    ]);

  if (!review) {
    notFound();
  }

  const mediaType = review.media_type as "libro" | "pelicula";

  const scoreByVoterAndTarget = new Map(
    (ratings ?? []).map((r) => [`${r.voter_token}:${r.target_type}`, r.score]),
  );

  const allComments = comments ?? [];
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
            const workScore = comment.voter_token
              ? (scoreByVoterAndTarget.get(`${comment.voter_token}:pelicula`) ?? null)
              : null;
            const reviewScore = comment.voter_token
              ? (scoreByVoterAndTarget.get(`${comment.voter_token}:resena`) ?? null)
              : null;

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
