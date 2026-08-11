import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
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
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-[230px] flex flex-1 flex-col">
        <Header />
        <div className="px-8 py-8">
          <Hero />
        </div>
        <div className="px-8 pb-8">
          <ReviewCarousel reviews={reviews} />
        </div>
        <div className="flex items-stretch gap-6 px-8 pb-12">
          <div className="flex-[25]">
            <RecommendationCard />
          </div>
          <div className="flex-[45]">
            <NextWorldSection />
          </div>
          <div className="flex-[30]">
            <ClubActivity />
          </div>
        </div>
      </main>
    </div>
  );
}
