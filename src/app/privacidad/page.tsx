import type { Metadata } from "next";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import LegalDocument from "@/components/legal/LegalDocument";
import { readLegalDoc } from "@/lib/legal/readLegalDoc";

// Requerido por el CSP con nonce de proxy.ts (§4.4): sin esto, Next
// prerenderiza esta página en build time, cuando no hay request (ni por
// tanto nonce) para inyectar en sus scripts.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Política de privacidad — El Club del Plot Twist",
  description:
    "Qué datos se recopilan, con qué finalidad y cómo ejercer tus derechos (LOPDP Ecuador).",
};

export default function PrivacidadPage() {
  const markdown = readLegalDoc("privacidad.md");

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-[230px] flex flex-1 flex-col">
        <Header />
        <div className="px-8 py-10">
          <LegalDocument markdown={markdown} />
        </div>
      </main>
    </div>
  );
}
