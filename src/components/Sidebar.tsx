"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  BookOpen,
  Library,
  Clapperboard,
  Star,
  Users,
  Info,
  Quote,
  X,
} from "lucide-react";
import { useMobileNav } from "@/components/MobileNavContext";

const navItems = [
  { label: "Inicio", icon: Home, href: "/" },
  { label: "Reseñas", icon: BookOpen, href: "/resenas" },
  { label: "Libros", icon: Library, href: "/libros" },
  { label: "Películas", icon: Clapperboard, href: "/peliculas" },
  { label: "Recomendaciones", icon: Star, href: "/recomendaciones" },
  { label: "Mi Club", icon: Users, href: "/mi-club" },
  { label: "Sobre nosotros", icon: Info, href: "/sobre-nosotros" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { open, setOpen } = useMobileNav();

  // Cierra el drawer al navegar — mismo pathname que ya se usa para
  // resaltar el link activo, no hace falta un listener aparte. No-op en
  // desktop (lg+): ahí `open` no controla nada visible (ver className del
  // <aside> abajo), así que llamarlo de más no tiene efecto visual.
  useEffect(() => {
    setOpen(false);
  }, [pathname, setOpen]);

  return (
    <>
      {/* Fondo oscurecido: solo existe como capa bajo lg, y solo mientras
          el drawer está abierto. pointer-events-none cuando está cerrado
          para que un click en esa zona (ya invisible) no bloquee nada. */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-ink/70 transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[230px] flex-col overflow-y-auto border-r border-line bg-sidebar p-6 pb-10 transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="flex items-center justify-between">
            <div className="font-display tracking-wide text-cream">
              <div className="text-sm">CLUB DEL</div>
              <div className="text-xl">
                PLOT TWIST<sup className="text-gold text-xs">✦</sup>
              </div>
            </div>
            {/* Solo tiene sentido como drawer (lg:hidden): en desktop el
                sidebar no se cierra, así que este botón no aplica ahí. */}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar menú"
              className="flex h-11 w-11 items-center justify-center rounded-soft text-sand transition-colors duration-300 hover:text-cream lg:hidden"
            >
              <X size={22} />
            </button>
          </div>

          <nav className="mt-8">
          <ul className="flex flex-col gap-0.5">
            {navItems.map(({ label, icon: Icon, href }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <li key={label}>
                  <Link
                    href={href}
                    className={
                      active
                        ? "flex min-h-11 items-center gap-3 rounded-soft border-l-2 border-gold bg-surface px-3 py-1.5 text-xs text-cream lg:min-h-0"
                        : "flex min-h-11 items-center gap-3 rounded-soft px-3 py-1.5 text-xs text-sand transition-colors duration-300 hover:bg-surface hover:text-cream lg:min-h-0"
                    }
                  >
                    <Icon size={18} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="mt-auto">
        <Quote size={20} className="text-gold/40" />
        <p className="mt-3 font-display text-sm italic leading-relaxed text-sand">
          &ldquo;Las mejores historias no solo se leen o se ven, se sienten,
          se viven y se recuerdan.&rdquo;
        </p>
        <svg
          width="64"
          height="12"
          viewBox="0 0 64 12"
          fill="none"
          className="mt-4 text-gold"
        >
          <path
            d="M1 6C17 -2 47 14 63 6"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="mt-6 rounded-card border border-line bg-surface p-6">
        <p className="text-xs tracking-widest text-cream uppercase">
          Únete al club
        </p>
        <p className="mt-2 text-xs text-sand">
          Forma parte de nuestra comunidad y comparte tu pasión por las
          historias.
        </p>
        <Link
          href="/unete"
          className="mt-4 flex min-h-11 w-full items-center justify-center rounded-soft bg-parchment py-2 text-center text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)]"
        >
          Quiero unirme ✦
        </Link>
      </div>

      <Link
        href="/creditos"
        className="mt-4 text-center text-[10px] text-sand/50 transition-colors duration-300 hover:text-sand"
      >
        Créditos de imágenes
      </Link>
      </aside>
    </>
  );
}
