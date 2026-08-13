import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/paramsSchema";
import ReviewForm from "@/components/admin/ReviewForm";
import { updateReview, deleteReview } from "./actions";
import DeleteReviewButton from "./DeleteReviewButton";

export default async function EditReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const supabase = await createClient();

  const { data: review, error } = await supabase
    .from("reviews")
    .select(
      "id, display_name, media_type, title, author, cover_image_url, admin_rating, review_text, status",
    )
    .eq("id", parsedId.data)
    .single();

  // Un id inexistente cae aquí igual (formato inválido ya se cortó arriba):
  // PostgREST devuelve error y no hay fila que mostrar. Esto es lo único
  // que necesita distinguir "no existe" de "no la puedo ver todavía" — con
  // una sola administradora en todo el sistema (§3.1) no hay un caso real
  // de "reseña de otra persona".
  if (error || !review) {
    notFound();
  }

  const boundUpdate = updateReview.bind(null, review.id);
  const boundDelete = deleteReview.bind(null, review.id);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link
        href="/admin"
        className="text-sm text-sand transition-colors duration-300 hover:text-cream"
      >
        ← Volver al panel
      </Link>

      <div className="mt-6 mb-12">
        <p className="text-xs tracking-[0.3em] text-sand uppercase">
          Escritorio de Meli
        </p>
        <h1 className="mt-3 font-display text-4xl text-cream">
          Editar reseña<sup className="text-lg text-gold">✦</sup>
        </h1>
      </div>

      <ReviewForm
        mode="edit"
        status={review.status as "draft" | "published"}
        action={boundUpdate}
        initial={{
          displayName: review.display_name ?? "",
          mediaType: review.media_type as "libro" | "pelicula",
          title: review.title,
          author: review.author ?? "",
          adminRating: review.admin_rating ?? 0,
          reviewText: review.review_text ?? "",
          coverUrl: review.cover_image_url,
        }}
      />

      <div className="mt-12 border-t border-line pt-8">
        <DeleteReviewButton action={boundDelete} />
      </div>
    </div>
  );
}
