import Link from "next/link";

// Pastillas de filtro/orden reutilizadas en las páginas de listado — nunca
// un <select> del navegador: border-line normalmente, gold cuando el
// filtro está activo. Cada opción es un link real (?orden=, u otra ruta),
// así que funcionan sin JavaScript y son compartibles por URL.
export default function FilterPills({
  options,
}: {
  options: { label: string; href: string; active: boolean }[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Link
          key={option.label}
          href={option.href}
          className={
            option.active
              ? "rounded-soft border border-gold/40 px-4 py-2 text-xs tracking-wide text-gold uppercase"
              : "rounded-soft border border-line px-4 py-2 text-xs tracking-wide text-sand uppercase transition-colors duration-300 hover:border-gold/40 hover:text-gold"
          }
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}
