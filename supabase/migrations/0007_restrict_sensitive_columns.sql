-- ============================================================================
-- El Club del Plot Twist — 0007_restrict_sensitive_columns.sql
--
-- Cierra un hallazgo de la auditoría final (§3.8, §4.2): `voter_token` e
-- `ip_hash` en `ratings`/`comments` están marcados "❌ Nunca visible" en
-- CLAUDE.md §3.8, pero RLS es a nivel de FILA, no de columna — las
-- políticas públicas de SELECT (`ratings_select_public`,
-- `comments_select_visible_or_admin`) dejan pasar la fila, y con eso
-- cualquiera puede pedir esas dos columnas directo por REST con la
-- publishable key pública, sin pasar por el código de la app en absoluto.
-- Confirmado en vivo con curl antes de este fix — no era teórico.
--
-- La app SÍ necesita leer estas columnas para dos cosas legítimas:
--   1. Correlacionar, junto a cada comentario, las calificaciones que esa
--      misma persona dio (§3.2, 0005) — antes se hacía trayendo
--      voter_token crudo al servidor y cruzando en JS.
--   2. Que un visitante vea su propio voto anterior al volver a la página
--      (InteractiveStarRating) — antes filtraba `ratings` por su propio
--      voter_token directo desde el navegador.
--
-- En vez de dejar las columnas legibles para poder hacer esto, se revoca
-- el SELECT por completo a nivel de Postgres (no una policy — un REVOKE
-- de columna, independiente de RLS) para anon/authenticated, y se agregan
-- dos funciones SECURITY DEFINER que hacen la correlación DENTRO de la
-- base y devuelven solo el resultado derivado (una puntuación, un
-- número) — nunca la columna cruda. Mismo patrón que is_admin() en
-- 0001_schema.sql: SECURITY DEFINER acá no es para saltarse RLS (las
-- policies de SELECT ya son `using (true)` en ambas tablas), sino para
-- saltarse el REVOKE de columna de abajo — sin DEFINER, la función
-- correría con los permisos de quien la llama y fallaría exactamente
-- igual que el REST directo.
-- ============================================================================


-- ── 1. Revocar el acceso directo a las columnas sensibles ──────────────────
--
-- 🔒 LISTA BLANCA, a propósito — no lista negra. Dos formas de llegar a lo
-- mismo, y se eligió la más estricta:
--   (a) lista negra: `revoke select (voter_token, ip_hash) on ... from ...`
--       — deja el resto de la tabla como estaba (heredado del setup por
--       defecto de Supabase, que da SELECT de tabla completa).
--   (b) lista blanca (la usada acá): `revoke select on TABLA` completa
--       primero, después `grant select (columnas seguras)` una por una.
--
-- La diferencia importa para el futuro, no solo para hoy: con (b), toda
-- columna que se agregue después a `ratings`/`comments` nace SIN acceso
-- para anon/authenticated hasta que alguien la agregue explícitamente a
-- un GRANT — fail-closed por defecto. Con (a), una columna nueva hereda
-- el SELECT de tabla completa que nunca se tocó, quedando pública por
-- default salvo que alguien se acuerde de sumarla a la lista negra —
-- fail-open. Por eso el mensaje de error de Postgres al probar esto como
-- `anon` es "permission denied for TABLE ratings" y no "for COLUMN
-- voter_token": la tabla no tiene NINGÚN grant de SELECT propio, todo lo
-- que se ve viene de los grants de columna explícitos de abajo.
--
-- ⚠️ Consecuencia práctica: si el día de mañana se agrega una columna a
-- `ratings` o `comments` (otra igual de sensible, o una inocente como
-- `updated_at` en `comments` si se le agrega ese trigger), no aparecerá
-- por REST para anon/authenticated hasta sumarla acá abajo con su propio
-- `grant select (...)`. No es un bug si eso pasa — es el comportamiento
-- por diseño — pero hay que acordarse de que existe esta lista.

revoke select on public.ratings from anon, authenticated;
grant select (id, review_id, target_type, score, created_at, updated_at)
  on public.ratings to anon, authenticated;

revoke select on public.comments from anon, authenticated;
grant select (id, review_id, alias, content, is_hidden, created_at)
  on public.comments to anon, authenticated;


-- ── 2. get_my_rating ─────────────────────────────────────────────────────
-- Reemplaza el filtro por voter_token que hacía InteractiveStarRating.tsx
-- directo contra `ratings` desde el navegador. Nunca devuelve voter_token
-- ni ip_hash, solo el score (o null si no votó). El voter_token es un
-- UUID generado con crypto.randomUUID() (§3.2) — adivinar uno ajeno para
-- aprovechar este lookup no es viable en la práctica (122 bits de azar).

create or replace function public.get_my_rating(
  p_review_id uuid,
  p_target_type text,
  p_voter_token text
)
returns int
language sql
security definer
set search_path = public
stable
as $$
  select score
  from public.ratings
  where review_id = p_review_id
    and target_type = p_target_type
    and voter_token = p_voter_token
  limit 1
$$;


-- ── 3. get_comments_with_scores ─────────────────────────────────────────
-- Reemplaza el SELECT crudo de voter_token en resena/[slug]/page.tsx y en
-- el panel de admin. Replica EXACTAMENTE la regla de visibilidad de
-- comments_select_visible_or_admin (is_hidden = false or is_admin()) — al
-- ser SECURITY DEFINER esta función salta RLS por completo, así que si
-- esta condición estuviera mal copiada un visitante vería comentarios
-- ocultos. movie_score/review_score son subconsultas correlacionadas por
-- voter_token DENTRO de la base — ese valor nunca sale de acá.

create or replace function public.get_comments_with_scores(p_review_id uuid)
returns table (
  id uuid,
  alias text,
  content text,
  is_hidden boolean,
  created_at timestamptz,
  movie_score int,
  review_score int
)
language sql
security definer
set search_path = public
stable
as $$
  select
    c.id,
    c.alias,
    c.content,
    c.is_hidden,
    c.created_at,
    (
      select r.score from public.ratings r
      where r.review_id = c.review_id
        and r.voter_token = c.voter_token
        and r.target_type = 'pelicula'
      limit 1
    ) as movie_score,
    (
      select r.score from public.ratings r
      where r.review_id = c.review_id
        and r.voter_token = c.voter_token
        and r.target_type = 'resena'
      limit 1
    ) as review_score
  from public.comments c
  where c.review_id = p_review_id
    and (c.is_hidden = false or public.is_admin())
  order by c.created_at asc
$$;


-- ============================================================================
-- ✅ VERIFICACIÓN — Byron: pegar este archivo en el SQL Editor de Supabase
-- y ejecutarlo. Después Claude verifica el resto con curl.
--
-- Verificación rápida en el propio SQL Editor tras correrlo:
--   [ ] select voter_token from ratings limit 1;   -- como el owner de la
--       conexión del SQL Editor (no anon/authenticated) esto SIGUE
--       funcionando — el REVOKE es solo para esos dos roles.
--   [ ] set role anon; select voter_token from ratings limit 1; reset role;
--       -- esto SÍ debe fallar. El mensaje real es "permission denied for
--       -- table ratings", no "for column voter_token" — es la lista
--       -- blanca de arriba (§1): la tabla no tiene NINGÚN SELECT propio
--       -- para anon, solo lo que cada grant de columna habilita
--       -- explícitamente. No es un error de la migración, es cómo se
--       -- eligió hacerlo.
--   [ ] set role anon; select id, score from ratings limit 1; reset role;
--       -- esto sigue funcionando (columnas en la lista blanca).
-- ============================================================================
