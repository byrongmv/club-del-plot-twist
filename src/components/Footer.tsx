"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// La mayoría de las páginas usan el layout fixed Sidebar (230px) + main con
// ml-[230px] (Home, /resenas, /resena/[slug], /mi-club, /unete...). Un pie
// global en el layout raíz queda FUERA de ese main, así que sin este ajuste
// el Sidebar (position: fixed, pinta por encima del flujo normal) taparía
// los primeros 230px del pie cada vez que sea visible en pantalla. Las
// páginas standalone (admin, login, créditos) no tienen sidebar — de ahí
// la lista corta de prefijos en vez de asumir "todas tienen sidebar".
const NO_SIDEBAR_PREFIXES = ["/admin", "/creditos"];

export default function Footer() {
  const pathname = usePathname();
  const hasSidebar = !NO_SIDEBAR_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  return (
    <footer
      className={`${hasSidebar ? "md:ml-[230px]" : ""} border-t border-line px-8 py-6 text-center text-xs text-sand/50`}
    >
      <Link
        href="/privacidad"
        className="transition-colors duration-300 hover:text-sand"
      >
        Privacidad
      </Link>
      <span className="mx-2" aria-hidden="true">
        ·
      </span>
      <Link
        href="/terminos"
        className="transition-colors duration-300 hover:text-sand"
      >
        Términos
      </Link>
      <span className="mx-2" aria-hidden="true">
        ·
      </span>
      <Link
        href="/creditos"
        className="transition-colors duration-300 hover:text-sand"
      >
        Créditos de imágenes
      </Link>
    </footer>
  );
}
