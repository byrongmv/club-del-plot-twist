import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import PageHeader from "@/components/PageHeader";
import { InstagramIcon, FacebookIcon } from "@/components/ui/SocialIcon";
import { SOCIAL_LINKS } from "@/lib/social";

// Requerido por el CSP con nonce de proxy.ts (§4.4): sin esto, Next
// prerenderiza esta página en build time, cuando no hay request (ni por
// tanto nonce) para inyectar en sus scripts.
export const dynamic = "force-dynamic";

const NETWORKS = [
  { key: "instagram" as const, label: "Instagram", Icon: InstagramIcon },
  { key: "facebook" as const, label: "Facebook", Icon: FacebookIcon },
];

export default function UnetePage() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-[230px] flex flex-1 flex-col">
        <Header />
        <div className="px-8 py-10">
          <PageHeader
            title="Únete al club"
            description="Síguenos en redes y sé parte de la conversación."
          />

          <div className="mt-14 flex flex-wrap justify-center gap-8">
            {NETWORKS.map(({ key, label, Icon }) => {
              const href = SOCIAL_LINKS[key];

              if (!href) {
                return (
                  <div
                    key={key}
                    className="flex w-44 cursor-not-allowed flex-col items-center gap-4 rounded-card border border-line bg-surface px-8 py-10 opacity-50"
                  >
                    <Icon size={48} className="text-sand" />
                    <div className="text-center">
                      <p className="font-display text-lg text-cream">{label}</p>
                      <p className="mt-1 text-xs text-sand">Próximamente</p>
                    </div>
                  </div>
                );
              }

              return (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-44 flex-col items-center gap-4 rounded-card border border-line bg-surface px-8 py-10 transition-shadow duration-300 hover:shadow-[0_0_24px_var(--color-gold)]"
                >
                  <Icon size={48} className="text-gold" />
                  <p className="font-display text-lg text-cream">{label}</p>
                </a>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
