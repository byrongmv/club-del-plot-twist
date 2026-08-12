import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatRelativeTime } from "@/lib/relativeTime";

type ActivityRow = {
  id: string;
  alias: string;
  created_at: string;
  review: { slug: string; title: string } | null;
};

export default async function ClubActivity() {
  const supabase = await createClient();
  // !inner + el filtro sobre review.status: sin esto, un comentario de una
  // reseña que ya no está publicada (o que RLS bloquea) llegaría con
  // review=null en vez de quedar afuera — más simple filtrarlo acá que
  // andar comprobando null en el render.
  const { data } = await supabase
    .from("comments")
    .select("id, alias, created_at, review:reviews!inner(slug, title, status)")
    .eq("is_hidden", false)
    .eq("review.status", "published")
    .order("created_at", { ascending: false })
    .limit(3);

  const items = (data ?? []) as unknown as ActivityRow[];

  return (
    <div className="flex h-full flex-col rounded-card border border-line bg-surface p-6">
      <h2 className="font-display text-xl text-cream">Actividad del club</h2>

      {items.length > 0 ? (
        <ul className="mt-4 flex flex-1 flex-col gap-4">
          {items.map(
            (item) =>
              item.review && (
                <li key={item.id}>
                  <Link
                    href={`/resena/${item.review.slug}`}
                    className="-m-1 flex items-center gap-3 rounded-soft p-1 transition-colors duration-300 hover:bg-ink/40"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface font-display text-sm text-cream">
                      {item.alias.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 text-xs leading-snug">
                      <p className="text-sand">
                        {item.alias} comentó en la reseña de
                      </p>
                      <p className="truncate text-cream">
                        {item.review.title}
                      </p>
                      {/* Calculado en el servidor a propósito (§ tiempo
                          relativo): un Date.now() del lado del cliente
                          daría un texto distinto al que ya vino en el
                          HTML — el mismo problema de desajuste que
                          Date.now() durante el render en un componente
                          cliente, evitado acá porque este componente
                          nunca se re-ejecuta en el navegador. */}
                      <p className="text-sand/60">
                        {formatRelativeTime(item.created_at)}
                      </p>
                    </div>
                  </Link>
                </li>
              ),
          )}
        </ul>
      ) : (
        <div className="bg-ink/30 mt-4 flex flex-1 items-center justify-center rounded-soft border border-line px-4 py-6 text-center text-sm text-sand">
          Todavía no hay actividad. Sé la primera persona en comentar.
        </div>
      )}
    </div>
  );
}
