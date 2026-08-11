import { Search, Moon, Bell, ChevronDown } from "lucide-react";

export default function Header() {
  return (
    <header className="flex h-20 items-center justify-between border-b border-line px-8">
      <div className="relative w-[350px]">
        <input
          type="text"
          placeholder="Busca libros, películas, reseñas…"
          className="h-11 w-full rounded-soft border border-line bg-surface px-4 pr-11 text-sm text-cream placeholder:text-sand transition-colors duration-300 focus:border-gold/40 focus:outline-none"
        />
        <Search
          size={18}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sand"
        />
      </div>

      <div className="flex items-center gap-6">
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
