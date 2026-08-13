import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import MeliCarousel from "@/components/MeliCarousel";
import { MELI_HERO, MELI_SECTIONS } from "@/lib/meliContent";

// Requerido por el CSP con nonce de proxy.ts (§4.4): sin esto, Next
// prerenderiza esta página en build time, cuando no hay request (ni por
// tanto nonce) para inyectar en sus scripts.
export const dynamic = "force-dynamic";

export default function MiClubPage() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-[230px] flex flex-1 flex-col">
        <Header />
        <div className="px-8 py-10">
          <div className="grid items-center gap-10 md:grid-cols-[1fr_260px]">
            <div>
              <p className="text-xs tracking-widest text-gold uppercase">
                {MELI_HERO.eyebrow}
              </p>
              <h1 className="mt-2 font-display text-4xl text-cream">
                {MELI_HERO.title} <span className="text-gold">✦</span>
              </h1>
              <p className="mt-3 max-w-md text-sm text-sand">
                {MELI_HERO.subtitle}
              </p>
            </div>
            <MeliCarousel />
          </div>

          <div className="mt-14 max-w-prose space-y-12">
            {MELI_SECTIONS.map((section) => (
              <div key={section.heading}>
                <h2 className="font-display text-2xl text-cream">
                  {section.heading}
                </h2>
                <div className="mt-4 space-y-4 font-display text-lg leading-loose text-cream">
                  {section.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
