"use client";

import { useState } from "react";
import Link from "next/link";
import { Moon, Bell, ChevronDown, Menu, Search, X } from "lucide-react";
import SearchBox from "@/components/SearchBox";
import { useMobileNav } from "@/components/MobileNavContext";

export default function Header() {
  const { setOpen } = useMobileNav();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Buscador desplegado (móvil): ocupa todo el header, todo lo demás se
  // oculta para dejarle sitio — es su propio estado, no una fila más.
  if (mobileSearchOpen) {
    return (
      <header className="flex h-20 items-center gap-2 border-b border-line px-4 lg:hidden">
        <SearchBox className="flex-1" autoFocus />
        <button
          type="button"
          onClick={() => setMobileSearchOpen(false)}
          aria-label="Cerrar búsqueda"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-soft text-sand transition-colors duration-300 hover:text-cream"
        >
          <X size={20} />
        </button>
      </header>
    );
  }

  return (
    <header className="flex h-20 items-center justify-between gap-3 border-b border-line px-4 sm:px-8">
      {/* Botón de menú + marca: solo en móvil, el sidebar (que ya lleva el
          logo) queda oculto ahí — la marca necesita seguir visible. */}
      <div className="flex items-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-soft text-cream transition-colors duration-300 hover:text-gold"
        >
          <Menu size={22} />
        </button>
        <Link href="/" className="font-display text-sm tracking-wide text-cream">
          PLOT TWIST<span className="text-gold">✦</span>
        </Link>
      </div>

      <div className="hidden lg:block">
        <SearchBox />
      </div>

      {/* Moon (tema) y Bell (notificaciones) son decorativos hoy — ningún
          onClick, ni toggle de tema ni sistema de notificaciones en el
          proyecto — no ganan su sitio en un header de 375px. "Mi Club" ya
          está en el menú como link con nombre propio, así que el avatar
          redundante tampoco se lleva el espacio que le sobra al móvil. */}
      <button
        type="button"
        onClick={() => setMobileSearchOpen(true)}
        aria-label="Buscar"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-soft text-cream transition-colors duration-300 hover:text-gold lg:hidden"
      >
        <Search size={20} />
      </button>

      <div className="hidden items-center gap-6 lg:flex">
        <Moon
          size={20}
          className="text-sand transition-colors duration-300 hover:text-cream"
        />
        <Bell
          size={20}
          className="text-sand transition-colors duration-300 hover:text-cream"
        />
        <div className="flex items-center gap-2">
          <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-line bg-surface text-cream">
            M
          </div>
          <span className="text-sm text-cream">Meli</span>
          <ChevronDown
            size={16}
            className="text-sand transition-colors duration-300 hover:text-cream"
          />
        </div>
      </div>
    </header>
  );
}
