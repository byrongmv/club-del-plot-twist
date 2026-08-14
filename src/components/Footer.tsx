"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// La mayoría de las páginas usan PageShell (Sidebar + main con
// lg:ml-[230px] — Home, /resenas, /resena/[slug], /mi-club, /unete...). Un
// pie global en el layout raíz queda FUERA de ese main, así que sin este
// ajuste el Sidebar (position: fixed, pinta por encima del flujo normal)
// taparía los primeros 230px del pie cada vez que sea visible en pantalla.
// El breakpoint (lg) tiene que calzar exacto con el de Sidebar.tsx/
// PageShell.tsx: por debajo de lg el sidebar es un drawer fuera de pantalla
// que no ocupa espacio, así que el pie tampoco debe desfasarse ahí. Las
// páginas standalone (admin, login, créditos) no usan PageShell — de ahí
// la lista corta de prefijos en vez de asumir "todas tienen sidebar".
const NO_SIDEBAR_PREFIXES = ["/admin", "/creditos"];

export default function Footer() {
  const pathname = usePathname();
  const hasSidebar = !NO_SIDEBAR_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  return (
    <footer
      className={`${hasSidebar ? "lg:ml-[230px]" : ""} border-t border-line px-4 py-6 text-center text-xs text-sand/50 sm:px-8`}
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
