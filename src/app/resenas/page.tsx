import ReviewListingPage from "@/components/ReviewListingPage";

export default function ResenasPage({
  searchParams,
}: {
  searchParams: Promise<{ orden?: string; pagina?: string }>;
}) {
  return (
    <ReviewListingPage
      basePath="/resenas"
      title="Reseñas"
      description="Todo lo que Meli ha reseñado, libros y películas, en un solo lugar."
      emptyMessage="Todavía no hay reseñas publicadas. Vuelve pronto."
      searchParams={searchParams}
    />
  );
}
