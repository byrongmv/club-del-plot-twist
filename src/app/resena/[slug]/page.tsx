import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import AtmosphericImage from "@/components/ui/AtmosphericImage";
import StarRating from "@/components/ui/StarRating";
import SectionDivider from "@/components/ui/SectionDivider";
import CommenterRatings from "@/components/CommenterRatings";
import { createClient } from "@/lib/supabase/server";
import { slugSchema } from "@/lib/paramsSchema";
import { excerpt } from "@/lib/text";
import InteractiveStarRating from "./InteractiveStarRating";
import CommentForm from "./CommentForm";
import ShareButtons from "./ShareButtons";
import { submitComment, toggleCommentHidden } from "./actions";

type ReviewPageProps = {
  params: Promise<{ slug: string }>;
};

const MEDIA_LABEL: Record<"libro" | "pelicula", string> = {
  libro: "Reseña de libro",
  pelicula: "Reseña de película",
};

const DATE_FORMATTER = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

// cache() memoiza por request: generateMetadata y la página piden la misma
// reseña sin duplicar la consulta a Supabase.
const getReview = cache(async (slug: string) => {
  // §4.5: corta antes de tocar la base si el slug ni siquiera tiene el
  // formato que produce slugify() — nunca puede matchear una fila real.
  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) return null;

  const supabase = await createClient();
  const { data: review, error } = await supabase
    .from("reviews")
    .select(
      "id, slug, display_name, media_type, title, author, cover_image_url, admin_rating, review_text, status, published_at",
    )
    .eq("slug", parsedSlug.data)
    .single();

  // Cubre tanto "no existe" como "es un borrador y quien pide esto no es
  // is_admin()": en ambos casos RLS (reviews_select_published_or_admin,
  // §4.2) simplemente no devuelve la fila — no hay forma de distinguirlos
  // desde aquí, y no hace falta: el resultado correcto es 404 en los dos.
  if (error || !review) return null;
  return review;
});

export async function generateMetadata({
  params,
}: ReviewPageProps): Promise<Metadata> {
  const { slug } = await params;
  const review = await getReview(slug);

  if (!review) return {};

  const description = excerpt(review.review_text ?? "", 160);

  return {
    title: `${review.title} — El Club del Plot Twist`,
    description,
    openGraph: {
      title: review.title,
      description,
      type: "article",
      images: review.cover_image_url ? [review.cover_image_url] : undefined,
    },
  };
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const { slug } = await params;
  const review = await getReview(slug);

  if (!review) {
    notFound();
  }

  const supabase = await createClient();

  const [{ data: stats }, { data: comments }, { data: isAdmin }, { data: reviewRatings }] =
    await Promise.all([
      supabase
        .from("review_stats")
        .select(
          "avg_movie_rating, count_movie_ratings, avg_review_rating, count_review_ratings, comment_count",
        )
        .eq("review_id", review.id)
        .single(),
      // RLS (comments_select_visible_or_admin) ya filtra is_hidden=false
      // para visitantes y muestra todo a is_admin() — no hace falta
      // repetir ese filtro aquí. voter_token viaja hasta aquí pero nunca
      // se pasa tal cual a ningún componente cliente ni se renderiza: solo
      // se usa abajo, en el servidor, para emparejar con `reviewRatings`.
      supabase
        .from("comments")
        .select("id, alias, content, is_hidden, created_at, voter_token")
        .eq("review_id", review.id)
        .order("created_at", { ascending: true }),
      supabase.rpc("is_admin"),
      // Para mostrar, junto a cada comentario, AMBAS calificaciones que
      // esa misma persona dio (§3.2, 0005): a la obra ('pelicula') y a la
      // reseña ('resena'). Sin filtrar target_type — se separan abajo.
      supabase
        .from("ratings")
        .select("voter_token, target_type, score")
        .eq("review_id", review.id),
    ]);

  const mediaType = review.media_type as "libro" | "pelicula";
  const movieOrBookLabel = mediaType === "libro" ? "el libro" : "la película";

  const scoreByVoterAndTarget = new Map(
    (reviewRatings ?? []).map((r) => [`${r.voter_token}:${r.target_type}`, r.score]),
  );

  const boundSubmitComment = submitComment.bind(
    null,
    review.id,
    review.slug,
  );

  // El nonce del CSP (§4.4, proxy.ts): sin pasárselo explícitamente al
  // <Script> de Turnstile en CommentForm, script-src con 'strict-dynamic'
  // lo bloquea — Next solo aplica el nonce automáticamente a SUS PROPIOS
  // scripts, no a los de terceros.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-[230px] flex flex-1 flex-col">
        <Header />

        <article className="mx-auto w-full max-w-4xl px-8 py-16">
          <div className="grid gap-10 sm:grid-cols-[240px_1fr] sm:items-end">
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded-card border border-line">
              {review.cover_image_url ? (
                <AtmosphericImage
                  asset={{
                    src: review.cover_image_url,
                    alt: `Portada de ${review.title}`,
                    treatment: "cover",
                  }}
                  sizes="240px"
                />
              ) : (
                <div className="h-full w-full bg-surface" />
              )}
            </div>

            <div>
              <span className="inline-block rounded border border-line px-2 py-1 text-[10px] tracking-widest text-sand uppercase">
                {MEDIA_LABEL[mediaType]}
              </span>

              <h1 className="mt-4 font-display text-5xl leading-tight text-cream sm:text-6xl">
                {review.title}
              </h1>
              <p className="mt-3 text-lg text-sand">{review.author}</p>

              <div className="mt-5">
                <StarRating rating={review.admin_rating ?? 0} size={20} />
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-3 text-sm text-sand">
            <span>por {review.display_name}</span>
            {review.published_at && (
              <>
                <span aria-hidden>·</span>
                <span>{DATE_FORMATTER.format(new Date(review.published_at))}</span>
              </>
            )}
          </div>

          <SectionDivider />

          {/* La reseña de Meli como bloque cerrado, con peso propio —
              separado del resto por fondo y margen, no solo por una línea. */}
          <div className="mx-auto max-w-prose rounded-card border border-line/60 bg-surface/40 px-8 py-12 sm:px-14">
            <div className="whitespace-pre-line font-display text-lg leading-loose text-cream">
              {review.review_text}
            </div>

            {/* Compartir (§3.5): al final de la reseña, discreto — no
                compite con el texto. */}
            <div className="mt-10 border-t border-line/40 pt-6">
              <ShareButtons
                slug={review.slug}
                cardData={{
                  title: review.title,
                  author: review.author,
                  mediaType,
                  coverUrl: review.cover_image_url,
                  adminRating: review.admin_rating ?? 0,
                  excerptText: excerpt(review.review_text ?? "", 280),
                  displayName: review.display_name,
                }}
              />
            </div>
          </div>

          <SectionDivider />

          <div className="mx-auto max-w-prose">
            <p className="font-display text-xl text-cream">
              Comentarios
              {comments && comments.length > 0 ? ` (${comments.length})` : ""}
            </p>

            <div className="mt-8 flex flex-col">
              {comments && comments.length > 0 ? (
                comments.map((comment) => {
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
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm text-cream">
                            {comment.alias}
                            {isAdmin && comment.is_hidden && (
                              <span className="ml-2 text-[10px] tracking-wide text-gold uppercase">
                                Oculto
                              </span>
                            )}
                          </p>
                          {/* Ambas calificaciones que esta misma persona
                              dio, etiquetadas, discretas junto al alias
                              (§3.2, 0005) — nunca sin decir cuál es cuál. */}
                          <CommenterRatings
                            mediaType={mediaType}
                            workScore={workScore}
                            reviewScore={reviewScore}
                          />
                        </div>
                        <p className="shrink-0 text-xs text-sand">
                          {DATE_FORMATTER.format(new Date(comment.created_at))}
                        </p>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-sand">
                        {comment.content}
                      </p>
                      {isAdmin && (
                        <form
                          action={toggleCommentHidden.bind(
                            null,
                            comment.id,
                            comment.is_hidden,
                            review.slug,
                          )}
                          className="mt-2"
                        >
                          <button
                            type="submit"
                            className="text-xs text-sand transition-colors duration-300 hover:text-gold"
                          >
                            {comment.is_hidden ? "Mostrar" : "Ocultar"}
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-sand">
                  Todavía no hay comentarios. Sé la primera persona en
                  escribir uno.
                </p>
              )}
            </div>

            <SectionDivider />

            <CommentForm
              action={boundSubmitComment}
              nonce={nonce}
              ratings={
                <>
                  <InteractiveStarRating
                    label={`Califica ${movieOrBookLabel}`}
                    reviewId={review.id}
                    // El CHECK de ratings.target_type solo admite
                    // 'pelicula' o 'resena' (§3.2) — 'pelicula' significa
                    // "la obra reseñada", sea libro o película, no
                    // literalmente el medio. La etiqueta visible sí
                    // distingue "el libro" / "la película".
                    targetType="pelicula"
                    initialAverage={stats?.avg_movie_rating ?? null}
                    initialCount={stats?.count_movie_ratings ?? 0}
                  />
                  <InteractiveStarRating
                    label="Califica la reseña"
                    reviewId={review.id}
                    targetType="resena"
                    initialAverage={stats?.avg_review_rating ?? null}
                    initialCount={stats?.count_review_ratings ?? 0}
                  />
                </>
              }
            />
          </div>
        </article>
      </main>
    </div>
  );
}
