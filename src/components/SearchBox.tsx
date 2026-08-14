"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Loader2 } from "lucide-react";
import AtmosphericImage from "@/components/ui/AtmosphericImage";
import { searchReviews, type SearchResult } from "@/lib/searchReviews";

const DEBOUNCE_MS = 300;
const MIN_LENGTH = 2;

const MEDIA_LABEL: Record<"libro" | "pelicula", string> = {
  libro: "Libro",
  pelicula: "Película",
};

export default function SearchBox({
  className = "w-[350px]",
  autoFocus = false,
}: {
  // Header.tsx la usa dos veces: ancho fijo en desktop (default), ancho
  // completo cuando se despliega en móvil (className="w-full").
  className?: string;
  autoFocus?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Descarta respuestas que llegan fuera de orden (una búsqueda lenta que
  // resuelve después de una más reciente) — solo la última cuenta.
  const requestIdRef = useRef(0);
  const router = useRouter();

  useEffect(() => {
    const trimmed = query.trim();
    clearTimeout(debounceRef.current);

    // Menos de MIN_LENGTH: no hay nada que buscar. No hace falta limpiar
    // resultados/loading acá — showDropdown ya oculta el desplegable
    // entero mientras el término sea corto, así que un resultado viejo en
    // estado simplemente no se muestra hasta la próxima búsqueda válida.
    if (trimmed.length < MIN_LENGTH) {
      requestIdRef.current += 1; // invalida cualquier búsqueda en vuelo
      return;
    }

    debounceRef.current = setTimeout(() => {
      const requestId = ++requestIdRef.current;
      setLoading(true);
      searchReviews(trimmed).then((found) => {
        if (requestId !== requestIdRef.current) return;
        setResults(found);
        setLoading(false);
        setSearched(true);
        setActiveIndex(-1);
      });
    }, DEBOUNCE_MS);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (i - 1 + results.length) % results.length);
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      router.push(`/resena/${results[activeIndex].slug}`);
      setOpen(false);
    }
  }

  const showDropdown = open && query.trim().length >= MIN_LENGTH;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        autoFocus={autoFocus}
        placeholder="Busca libros, películas, reseñas…"
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls="search-results"
        aria-autocomplete="list"
        className="h-11 w-full rounded-soft border border-line bg-surface px-4 pr-11 text-sm text-cream placeholder:text-sand transition-colors duration-300 focus:border-gold/40 focus:outline-none"
      />
      <Search
        size={18}
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sand"
      />

      {showDropdown && (
        <div
          id="search-results"
          role="listbox"
          className="absolute top-[calc(100%+8px)] right-0 left-0 z-20 max-h-[420px] overflow-y-auto rounded-card border border-line bg-surface shadow-lg"
        >
          {loading ? (
            <div className="flex items-center gap-2 px-4 py-4 text-xs text-sand">
              <Loader2 size={14} className="animate-spin" />
              Buscando…
            </div>
          ) : results.length > 0 ? (
            <ul>
              {results.map((result, index) => (
                <li key={result.slug} role="option" aria-selected={index === activeIndex}>
                  <Link
                    href={`/resena/${result.slug}`}
                    onClick={() => setOpen(false)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={
                      index === activeIndex
                        ? "flex items-center gap-3 bg-ink/40 px-4 py-3 transition-colors duration-300"
                        : "flex items-center gap-3 px-4 py-3 transition-colors duration-300 hover:bg-ink/40"
                    }
                  >
                    <div className="bg-surface relative aspect-[2/3] w-9 shrink-0 overflow-hidden rounded-soft border border-line">
                      {result.coverUrl && (
                        <AtmosphericImage
                          asset={{
                            src: result.coverUrl,
                            alt: "",
                            treatment: "cover",
                          }}
                          sizes="36px"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm text-cream">
                        {result.title}
                      </p>
                      <p className="truncate text-xs text-sand">
                        {result.author}
                        {result.author && " · "}
                        {MEDIA_LABEL[result.mediaType]}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : searched ? (
            <p className="px-4 py-4 text-xs text-sand">
              Sin resultados para «{query.trim()}»
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
