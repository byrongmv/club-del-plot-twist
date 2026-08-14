import PageShell from "@/components/PageShell";
import PageHeader from "@/components/PageHeader";
import ReviewGrid from "@/components/ReviewGrid";
import Pagination from "@/components/Pagination";
import { getPublishedReviews } from "@/lib/reviews";
import { pageParamSchema } from "@/lib/paramsSchema";

// Interpretación actual de "lo que Meli más recomienda": las reseñas con
// admin_rating de 5 estrellas (§ CLAUDE.md). Si más adelante se quiere un
// sistema de destacados manuales, este filtro es lo único que cambia.
export default async function RecomendacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const { pagina } = await searchParams;
  const page = pageParamSchema.parse(pagina);

  const { reviews, totalPages } = await getPublishedReviews({
    onlyFiveStars: true,
    page,
  });

  return (
    <PageShell>
      <div className="px-4 py-8 sm:px-8 sm:py-10">
        <PageHeader
          title="Recomendaciones"
          description="Las reseñas a las que Meli les dio la calificación más alta."
        />

        <div className="mt-8">
          <ReviewGrid
            reviews={reviews}
            emptyMessage="Todavía no hay ninguna reseña con la calificación más alta. Vuelve pronto."
          />
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          buildHref={(p) => `/recomendaciones?pagina=${p}`}
        />
      </div>
    </PageShell>
  );
}
