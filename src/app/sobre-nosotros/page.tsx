import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import PageHeader from "@/components/PageHeader";

// Contenido de ejemplo (§ instrucción explícita): Meli lo reemplaza
// editando este archivo directamente — no hace falta ninguna capa de CMS
// para esto.
//
// force-dynamic requerido por el CSP con nonce de proxy.ts (§4.4): sin
// esto, Next prerenderiza esta página en build time, cuando no hay
// request (ni por tanto nonce) para inyectar en sus scripts.
export const dynamic = "force-dynamic";

export default function SobreNosotrosPage() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-[230px] flex flex-1 flex-col">
        <Header />
        <div className="px-8 py-10">
          <PageHeader
            title="Sobre nosotros"
            description="Quiénes somos y de qué va este club."
          />

          <div className="mt-10 max-w-prose space-y-6 font-display text-lg leading-loose text-cream">
            <p>
              El Club del Plot Twist nació de una costumbre muy simple:
              anotar, después de cada libro o película, qué fue lo que se
              quedó dando vueltas. No una calificación fría, sino la voz de
              quien lo vivió — con sus dudas, sus favoritismos y esa frase
              que a veces se subraya dos veces.
            </p>
            <p>
              Aquí solo Meli publica reseñas. Cada una lleva su nombre o el
              alias que ella elija, su calificación y el texto completo, sin
              editar por nadie más. No es un blog de consenso ni un
              agregador de opiniones — es un espacio con una sola voz
              curatorial.
            </p>
            <p>
              Lo que sí es compartido es la conversación alrededor de cada
              reseña: cualquiera puede leer, calificar la obra y la reseña
              misma, y dejar un comentario firmando con el alias que
              prefiera — sin necesidad de crear una cuenta.
            </p>
            <p>
              La idea de fondo es sencilla: las mejores historias no
              terminan cuando se cierra el libro o se apagan los créditos.
              Siguen un rato más, en la conversación que dejan después.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
