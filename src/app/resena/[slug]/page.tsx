import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import AtmosphericImage from "@/components/ui/AtmosphericImage";
import StarRating from "@/components/ui/StarRating";
import { createClient } from "@/lib/supabase/server";
import { excerpt } from "@/lib/text";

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
  const supabase = await createClient();
  const { data: review, error } = await supabase
    .from("reviews")
    .select(
      "id, slug, display_name, media_type, title, author, cover_image_url, admin_rating, review_text, status, published_at",
    )
    .eq("slug", slug)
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

  // Se trae ahora para que exista cuando se construyan las calificaciones
  // de visitantes y el contador de comentarios — todavía no se muestra
  // nada de esto en la página.
  const supabase = await createClient();
  await supabase
    .from("review_stats")
    .select(
      "avg_movie_rating, count_movie_ratings, avg_review_rating, count_review_ratings, comment_count",
    )
    .eq("review_id", review.id)
    .single();

  const mediaType = review.media_type as "libro" | "pelicula";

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

          <div className="my-12 text-center text-lg text-gold" aria-hidden>
            ✦
          </div>

          <div className="mx-auto max-w-prose whitespace-pre-line font-display text-lg leading-loose text-cream">
            {review.review_text}
          </div>

          <div className="my-16 text-center text-lg text-gold" aria-hidden>
            ✦
          </div>

          {/* Espacio reservado para lo que viene después: calificación de
              visitantes, comentarios, descargar como imagen y copiar
              enlace. Todavía no se construye nada de esto (ver tarea). */}
          <div className="mx-auto max-w-prose text-center">
            <p className="font-display text-xl text-cream">Comentarios</p>
            <p className="mt-2 text-sm text-sand">Próximamente.</p>
          </div>
        </article>
      </main>
    </div>
  );
}
