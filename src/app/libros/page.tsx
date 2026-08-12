import ReviewListingPage from "@/components/ReviewListingPage";

export default function LibrosPage({
  searchParams,
}: {
  searchParams: Promise<{ orden?: string; pagina?: string }>;
}) {
  return (
    <ReviewListingPage
      mediaType="libro"
      basePath="/libros"
      title="Libros"
      description="Reseñas de libros, de la primera página a la última."
      emptyMessage="Todavía no hay reseñas de libros. Vuelve pronto."
      searchParams={searchParams}
    />
  );
}
