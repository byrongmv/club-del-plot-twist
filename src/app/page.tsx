import PageShell from "@/components/PageShell";
import Hero from "@/components/Hero";
import ReviewCarousel from "@/components/ReviewCarousel";
import RecommendationCard from "@/components/RecommendationCard";
import NextWorldSection from "@/components/NextWorldSection";
import ClubActivity from "@/components/ClubActivity";
import { createClient } from "@/lib/supabase/server";
import type { Review } from "@/lib/types";

async function getLatestReviews(): Promise<Review[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("slug, title, author, media_type, admin_rating, cover_image_url")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(12);

  if (!data) return [];

  return data.map((row) => ({
    slug: row.slug,
    title: row.title,
    author: row.author ?? "",
    mediaType: row.media_type as Review["mediaType"],
    rating: row.admin_rating ?? 0,
    cover: {
      src: row.cover_image_url ?? "",
      alt: `Portada de ${row.title}`,
      treatment: "cover",
    },
  }));
}

export default async function Home() {
  const reviews = await getLatestReviews();

  return (
    <PageShell>
      <div className="px-4 py-6 sm:px-8 sm:py-8">
        <Hero />
      </div>
      <div className="px-4 pb-6 sm:px-8 sm:pb-8">
        <ReviewCarousel reviews={reviews} />
      </div>
      {/* Orden en móvil: mismo orden de lectura izquierda→derecha que ya
          tenía la fila de escritorio (no un orden nuevo) — la recomendación
          de Meli primero (el gancho: una reseña puntual y curada), después
          el selector de mundos (navegación amplia, más necesaria en móvil
          porque el sidebar ahora vive escondido detrás del menú), y la
          actividad del club al final (prueba social ambiental, no la
          entrada principal a la página). */}
      <div className="flex flex-col gap-6 px-4 pb-8 sm:px-8 sm:pb-12 lg:flex-row lg:items-stretch">
        <div className="lg:flex-[25]">
          <RecommendationCard />
        </div>
        <div className="lg:flex-[45]">
          <NextWorldSection />
        </div>
        <div className="lg:flex-[30]">
          <ClubActivity />
        </div>
      </div>
    </PageShell>
  );
}
