import type { ReactNode } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";

// Sidebar + Header + el desfase para el sidebar fijo se repetía idéntico
// en cada página (9 archivos) — centralizarlo acá evita que el breakpoint
// del sidebar responsive (lg, ver Sidebar.tsx) tenga que mantenerse
// sincronizado a mano en cada uno. El padding/estructura del contenido
// interno queda a cargo de cada página, porque varía demasiado (home tiene
// 3 secciones con paddings distintos, la reseña usa un <article> propio).
export default function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex flex-1 flex-col lg:ml-[230px]">
        <Header />
        {children}
      </main>
    </div>
  );
}
