import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import ReviewCarousel from "@/components/ReviewCarousel";
import RecommendationCard from "@/components/RecommendationCard";
import NextWorldSection from "@/components/NextWorldSection";
import ClubActivity from "@/components/ClubActivity";
import { MOCK_REVIEWS } from "@/lib/mockReviews";

export default function Home() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-[230px] flex flex-1 flex-col">
        <Header />
        <div className="px-8 py-8">
          <Hero />
        </div>
        <div className="px-8 pb-8">
          <ReviewCarousel reviews={MOCK_REVIEWS} />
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
