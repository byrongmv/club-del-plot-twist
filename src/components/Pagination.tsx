import Link from "next/link";

export default function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="mt-10 flex items-center justify-center gap-4">
      {page > 1 ? (
        <Link
          href={buildHref(page - 1)}
          className="rounded-soft border border-line px-4 py-2 text-xs tracking-wide text-sand uppercase transition-colors duration-300 hover:border-gold/40 hover:text-gold"
        >
          ← Anterior
        </Link>
      ) : (
        <span className="rounded-soft border border-line px-4 py-2 text-xs tracking-wide text-sand/30 uppercase">
          ← Anterior
        </span>
      )}

      <span className="text-xs text-sand">
        Página {page} de {totalPages}
      </span>

      {page < totalPages ? (
        <Link
          href={buildHref(page + 1)}
          className="rounded-soft border border-line px-4 py-2 text-xs tracking-wide text-sand uppercase transition-colors duration-300 hover:border-gold/40 hover:text-gold"
        >
          Siguiente →
        </Link>
      ) : (
        <span className="rounded-soft border border-line px-4 py-2 text-xs tracking-wide text-sand/30 uppercase">
          Siguiente →
        </span>
      )}
    </div>
  );
}
