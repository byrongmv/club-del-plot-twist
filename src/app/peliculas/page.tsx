import ReviewListingPage from "@/components/ReviewListingPage";

export default function PeliculasPage({
  searchParams,
}: {
  searchParams: Promise<{ orden?: string; pagina?: string }>;
}) {
  return (
    <ReviewListingPage
      mediaType="pelicula"
      basePath="/peliculas"
      title="Películas"
      description="Reseñas de películas, de los títulos a los créditos finales."
      emptyMessage="Todavía no hay reseñas de películas. Vuelve pronto."
      searchParams={searchParams}
    />
  );
}
