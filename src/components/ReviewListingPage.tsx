import PageShell from "@/components/PageShell";
import PageHeader from "@/components/PageHeader";
import ReviewGrid from "@/components/ReviewGrid";
import FilterPills from "@/components/FilterPills";
import Pagination from "@/components/Pagination";
import { getPublishedReviews, type ReviewSort } from "@/lib/reviews";
import { reviewSortSchema, pageParamSchema } from "@/lib/paramsSchema";
import type { MediaType } from "@/lib/types";

const SORT_LABELS: Record<ReviewSort, string> = {
  recientes: "Más recientes",
  calificacion: "Mejor calificadas",
  comentarios: "Más comentadas",
};

const TYPE_FILTERS: { label: string; href: string }[] = [
  { label: "Todas", href: "/resenas" },
  { label: "Libros", href: "/libros" },
  { label: "Películas", href: "/peliculas" },
];

// Vista compartida por /resenas, /libros y /peliculas (§ instrucción:
// "igual que /resenas pero filtrado" — se resuelve reutilizando esta
// misma vista con un mediaType distinto, no copiándola tres veces).
export default async function ReviewListingPage({
  mediaType,
  basePath,
  title,
  description,
  emptyMessage,
  searchParams,
}: {
  mediaType?: MediaType;
  basePath: string;
  title: string;
  description: string;
  emptyMessage: string;
  searchParams: Promise<{ orden?: string; pagina?: string }>;
}) {
  const { orden, pagina } = await searchParams;
  const sort: ReviewSort = reviewSortSchema.parse(orden);
  const page = pageParamSchema.parse(pagina);

  const { reviews, totalPages } = await getPublishedReviews({
    mediaType,
    sort,
    page,
  });

  return (
    <PageShell>
      <div className="px-4 py-8 sm:px-8 sm:py-10">
        <PageHeader title={title} description={description} />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <FilterPills
            options={TYPE_FILTERS.map((f) => ({
              label: f.label,
              href: f.href,
              active: f.href === basePath,
            }))}
          />
          <FilterPills
            options={(Object.keys(SORT_LABELS) as ReviewSort[]).map((s) => ({
              label: SORT_LABELS[s],
              href: `${basePath}?orden=${s}`,
              active: s === sort,
            }))}
          />
        </div>

        <div className="mt-8">
          <ReviewGrid reviews={reviews} emptyMessage={emptyMessage} />
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          buildHref={(p) => `${basePath}?orden=${sort}&pagina=${p}`}
        />
      </div>
    </PageShell>
  );
}
