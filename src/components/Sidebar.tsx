"use client";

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
} from "lucide-react";

const navItems = [
  { label: "Inicio", icon: Home, href: "/" },
  { label: "Reseñas", icon: BookOpen, href: "/resenas" },
  { label: "Libros", icon: Library, href: "/libros" },
  { label: "Películas", icon: Clapperboard, href: "/peliculas" },
  { label: "Recomendaciones", icon: Star, href: "/recomendaciones" },
  // Mi Club y Únete al club quedan para después (§3.9, §3.10) — llevan su
  // propio trabajo (perfil público, redes sociales pendientes).
  { label: "Mi Club", icon: Users, href: "#" },
  { label: "Sobre nosotros", icon: Info, href: "/sobre-nosotros" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 flex w-[230px] flex-col border-r border-line bg-sidebar p-6 pb-10">
      <div>
        <div className="font-display tracking-wide text-cream">
          <div className="text-sm">CLUB DEL</div>
          <div className="text-xl">
            PLOT TWIST<sup className="text-gold text-xs">✦</sup>
          </div>
        </div>

        <nav className="mt-8">
          <ul className="flex flex-col gap-0.5">
            {navItems.map(({ label, icon: Icon, href }) => {
              const active =
                href !== "#" &&
                (href === "/" ? pathname === "/" : pathname.startsWith(href));
              return (
                <li key={label}>
                  <Link
                    href={href}
                    className={
                      active
                        ? "flex items-center gap-3 rounded-soft border-l-2 border-gold bg-surface px-3 py-1.5 text-xs text-cream"
                        : "flex items-center gap-3 rounded-soft px-3 py-1.5 text-xs text-sand transition-colors duration-300 hover:bg-surface hover:text-cream"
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
        <button className="mt-4 w-full rounded-soft bg-parchment py-2 text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)]">
          Quiero unirme ✦
        </button>
      </div>

      <Link
        href="/creditos"
        className="mt-4 text-center text-[10px] text-sand/50 transition-colors duration-300 hover:text-sand"
      >
        Créditos de imágenes
      </Link>
    </aside>
  );
}
