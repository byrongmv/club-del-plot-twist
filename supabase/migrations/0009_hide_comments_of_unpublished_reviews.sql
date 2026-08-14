-- ============================================================================
-- El Club del Plot Twist — 0009_hide_comments_of_unpublished_reviews.sql
--
-- Cierra el hallazgo adicional anotado en 0007 (§4.2 de CLAUDE.md): ni la
-- policy original de `comments` (0001_schema.sql) ni get_comments_with_scores
-- (0007) revisaban el `status` de la reseña dueña del comentario, solo
-- `is_hidden`. Si una reseña se publicó, juntó comentarios, y volvió a
-- borrador ("Volver a borrador"), esos comentarios seguían siendo legibles
-- por review_id — para cualquiera, no solo para la admin.
--
-- Regla nueva, igual en los dos caminos (policy y función): un comentario
-- es legible si is_admin(), o si NO está oculto Y su reseña está
-- publicada. Ya no alcanza con "no está oculto".
-- ============================================================================


-- ── 1. Policy de comments ───────────────────────────────────────────────
-- ALTER POLICY en vez de DROP+CREATE: mismo nombre, mismo FOR SELECT,
-- solo cambia el USING.

alter policy "comments_select_visible_or_admin"
  on public.comments
  using (
    public.is_admin()
    or (
      is_hidden = false
      and exists (
        select 1 from public.reviews r
        where r.id = comments.review_id and r.status = 'published'
      )
    )
  );


-- ── 2. get_comments_with_scores ─────────────────────────────────────────
-- Misma condición que la policy de arriba, literalmente — es la razón de
-- ser de esta migración: los dos caminos tienen que decir lo mismo.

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
    and (
      public.is_admin()
      or (
        c.is_hidden = false
        and exists (
          select 1 from public.reviews rv
          where rv.id = c.review_id and rv.status = 'published'
        )
      )
    )
  order by c.created_at asc
$$;


-- ── 3. upsert_rating — validación explícita ─────────────────────────────
-- Antes confiaba enteramente en el CHECK de la tabla (target_type in
-- ('pelicula','resena'), score between 1 and 5, 0001_schema.sql) — seguro,
-- pero un valor inválido llegaba como el error crudo de Postgres por la
-- violación del CHECK. Esto no reemplaza el CHECK (sigue ahí, sigue
-- aplicándose siempre) — es un mensaje claro ANTES de llegar a él, para
-- quien invoque el RPC directo sin pasar por el Zod de submitRating.
-- LANGUAGE plpgsql en vez de sql: hace falta para el IF/RAISE.

create or replace function public.upsert_rating(
  p_review_id uuid,
  p_target_type text,
  p_score int,
  p_voter_token text,
  p_ip_hash text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_target_type not in ('pelicula', 'resena') then
    raise exception 'target_type inválido: % (debe ser pelicula o resena)', p_target_type;
  end if;

  if p_score is null or p_score < 1 or p_score > 5 then
    raise exception 'score inválido: % (debe ser un entero entre 1 y 5)', p_score;
  end if;

  insert into public.ratings (review_id, target_type, score, voter_token, ip_hash)
  values (p_review_id, p_target_type, p_score, p_voter_token, p_ip_hash)
  on conflict (review_id, voter_token, target_type)
  do update set score = excluded.score, ip_hash = excluded.ip_hash;
end;
$$;


-- ============================================================================
-- ✅ VERIFICACIÓN — Byron: correr esto en el SQL Editor, y avisar cuando
-- esté aplicado. Después Claude verifica el resto con curl.
--
--   [ ] select is_hidden from comments limit 1;  -- sigue funcionando igual
--       para el owner de la conexión del SQL Editor (sin cambios ahí).
--   [ ] select public.upsert_rating(
--         '00000000-0000-0000-0000-000000000000'::uuid, 'invalido', 3,
--         'test', 'test'
--       );
--       -- debe fallar con "target_type inválido: invalido ..." — mensaje
--       -- claro, no el error crudo del CHECK.
-- ============================================================================
