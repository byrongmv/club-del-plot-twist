-- ============================================================================
-- El Club del Plot Twist — 0001_schema.sql
-- Esquema base: 4 tablas (§3.2 de CLAUDE.md), RLS (§4.2), función is_admin(),
-- vista de agregados, índices y triggers de updated_at.
--
-- NO crea la cuenta de la administradora (eso va en una migración aparte).
-- NO hay tabla `profiles`: este proyecto no tiene registro de usuarios
-- (§3.1). `ratings` y `comments` no llevan user_id — son anónimos por
-- diseño, identificados por voter_token/alias, no por cuenta.
--
-- Pégalo tal cual en el SQL Editor de Supabase y ejecútalo una sola vez.
-- ============================================================================


-- ============================================================================
-- 1. admins
--    Única cuenta del sistema. Sin políticas de escritura para nadie: esta
--    tabla solo se modifica a mano desde el SQL Editor (migración aparte).
-- ============================================================================

create table public.admins (
  user_id     uuid primary key references auth.users (id),
  created_at  timestamptz not null default now()
);

alter table public.admins enable row level security;

create policy "admins_select_self"
  on public.admins
  for select
  using (auth.uid() = user_id);

-- A propósito: no hay policy de insert/update/delete. Con RLS activo y
-- ninguna policy que cubra esas operaciones, quedan denegadas para todo
-- el mundo (incluida la propia admin) salvo la service_role, que este
-- proyecto no usa desde la app (§4.1). Solo se escribe vía SQL Editor.


-- ============================================================================
-- 2. is_admin() — función helper usada por las policies de abajo.
--
--    ¿Por qué SECURITY DEFINER? Sin él, la función se ejecuta con los
--    permisos de quien la invoca (SECURITY INVOKER, el default). Eso
--    significa que la consulta `select 1 from admins ...` de aquí adentro
--    quedaría, a su vez, sujeta a las policies RLS de `admins` en el
--    momento de evaluarse — y esas policies se evalúan cada vez que
--    cualquier otra tabla (reviews, comments) llama a is_admin() dentro de
--    SU PROPIA policy. Esto puede derivar en evaluación recursiva de RLS
--    (una policy que dispara la evaluación de RLS de otra tabla, que a su
--    vez puede volver a intentar evaluar la primera) y en el mejor de los
--    casos duplica trabajo innecesario en cada fila. SECURITY DEFINER hace
--    que la función corra con los permisos de quien la creó (bypassa RLS
--    de `admins` para esta única consulta interna, controlada y de solo
--    lectura), evitando el ciclo. `set search_path = public` evita que
--    alguien secuestre la función apuntando `admins` a otra tabla vía un
--    search_path manipulado.
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;


-- ============================================================================
-- 3. reviews
-- ============================================================================

create table public.reviews (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,
  admin_id          uuid not null references public.admins (user_id),
  display_name      text,
  media_type        text not null check (media_type in ('libro', 'pelicula')),
  title             text not null,
  cover_image_url   text,
  admin_rating      int check (admin_rating is null or admin_rating between 1 and 5),
  review_text       text,
  status            text not null default 'draft' check (status in ('draft', 'published')),
  published_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

alter table public.reviews enable row level security;

-- reviews.slug ya tiene índice implícito por el UNIQUE de arriba.
create index reviews_status_idx on public.reviews (status);

create policy "reviews_select_published_or_admin"
  on public.reviews
  for select
  using (status = 'published' or public.is_admin());

create policy "reviews_insert_admin_only"
  on public.reviews
  for insert
  with check (public.is_admin());

create policy "reviews_update_admin_only"
  on public.reviews
  for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "reviews_delete_admin_only"
  on public.reviews
  for delete
  using (public.is_admin());


-- ============================================================================
-- 4. ratings — sin user_id. Votos anónimos identificados por voter_token
--    (generado en el navegador, ver §3.2). ip_hash nunca llega desde el
--    cliente: siempre se calcula en el servidor (§4.2).
-- ============================================================================

create table public.ratings (
  id            uuid primary key default gen_random_uuid(),
  review_id     uuid not null references public.reviews (id) on delete cascade,
  target_type   text not null check (target_type in ('pelicula', 'resena')),
  score         int not null check (score between 1 and 5),
  voter_token   text not null,
  ip_hash       text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (review_id, voter_token, target_type)
);

alter table public.ratings enable row level security;

create index ratings_review_id_idx on public.ratings (review_id);

create policy "ratings_select_public"
  on public.ratings
  for select
  using (true);

-- 🔴 A propósito: anon puede escribir. RLS no distingue humano de bot;
-- esa defensa es CAPTCHA + rate limiting + honeypot en el servidor (§3.7b),
-- no esta policy. UPDATE está permitido para que el upsert por
-- (review_id, voter_token, target_type) actualice el voto en vez de
-- fallar por duplicado.
create policy "ratings_insert_public"
  on public.ratings
  for insert
  with check (true);

create policy "ratings_update_public"
  on public.ratings
  for update
  using (true)
  with check (true);

-- Sin policy de delete: nadie puede borrar ratings vía API.


-- ============================================================================
-- 5. comments — sin user_id. Alias libre elegido por el visitante (§3.2).
--    El alias NO es identidad: dos visitantes pueden repetirlo.
-- ============================================================================

create table public.comments (
  id            uuid primary key default gen_random_uuid(),
  review_id     uuid not null references public.reviews (id) on delete cascade,
  alias         text not null check (char_length(alias) between 2 and 30),
  content       text not null check (char_length(content) between 1 and 2000),
  is_hidden     boolean not null default false,
  ip_hash       text,
  created_at    timestamptz not null default now()
);

alter table public.comments enable row level security;

create index comments_review_id_idx on public.comments (review_id);

-- 🆕 Extensión sobre la tabla literal de §4.2: esta agrega "o is_admin()"
-- a la policy de SELECT. Sin esto, la administradora no podría ver los
-- comentarios que ya ocultó para revisarlos — solo vería lo mismo que un
-- visitante. Si no lo quieres, cambia el `or public.is_admin()` por nada.
create policy "comments_select_visible_or_admin"
  on public.comments
  for select
  using (is_hidden = false or public.is_admin());

-- 🔴 A propósito: anon puede escribir (§3.7b: CAPTCHA + rate limiting +
-- honeypot son la barrera real, no esta policy).
create policy "comments_insert_public"
  on public.comments
  for insert
  with check (true);

create policy "comments_update_admin_only"
  on public.comments
  for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "comments_delete_admin_only"
  on public.comments
  for delete
  using (public.is_admin());


-- ============================================================================
-- 6. updated_at automático — reviews y ratings (comments no lo lleva, no
--    hace falta: §3.2 no lo incluye en esa tabla).
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row
  execute function public.set_updated_at();

create trigger ratings_set_updated_at
  before update on public.ratings
  for each row
  execute function public.set_updated_at();


-- ============================================================================
-- 7. review_stats — vista de agregados (§3.2).
--    security_invoker = true: sin esto, una vista corre por defecto con
--    los permisos de quien la creó, no de quien consulta, lo que podría
--    saltarse el RLS de reviews/ratings/comments para quien la use. Con
--    security_invoker, un visitante anónimo que consulte review_stats solo
--    ve agregados de lo que su propio RLS le dejaría ver (reviews
--    publicadas, comentarios no ocultos) — igual que si consultara las
--    tablas directamente.
-- ============================================================================

create or replace view public.review_stats
with (security_invoker = true) as
select
  r.id as review_id,
  avg(rt.score) filter (where rt.target_type = 'pelicula')   as avg_movie_rating,
  count(rt.id)  filter (where rt.target_type = 'pelicula')   as count_movie_ratings,
  avg(rt.score) filter (where rt.target_type = 'resena')     as avg_review_rating,
  count(rt.id)  filter (where rt.target_type = 'resena')     as count_review_ratings,
  (
    select count(*)
    from public.comments c
    where c.review_id = r.id and c.is_hidden = false
  ) as comment_count
from public.reviews r
left join public.ratings rt on rt.review_id = r.id
group by r.id;


-- ============================================================================
-- ✅ CHECKLIST DE PRUEBAS MANUALES — hacer después de ejecutar este archivo
--
-- Todavía NO existe ninguna admin (esa migración va aparte), así que estas
-- pruebas se hacen sin sesión (rol `anon`) desde el SQL Editor cambiando el
-- rol con `set role anon;` (y `reset role;` para volver), o desde el
-- cliente de la app sin haber iniciado sesión.
--
-- DEBE FALLAR (RLS bloquea):
--   [ ] INSERT INTO admins (...) como anon.
--   [ ] INSERT INTO reviews (...) como anon.
--   [ ] UPDATE reviews SET status = 'published' como anon.
--   [ ] DELETE FROM reviews como anon.
--   [ ] UPDATE comments SET is_hidden = false como anon (solo admin puede).
--   [ ] DELETE FROM comments como anon.
--   [ ] SELECT * FROM reviews WHERE status = 'draft' como anon → 0 filas
--       (no da error; RLS simplemente filtra la fila, no la muestra).
--   [ ] SELECT * FROM comments WHERE is_hidden = true como anon → 0 filas.
--
-- DEBE FUNCIONAR (por diseño, aunque sea rol anon):
--   [ ] SELECT * FROM reviews WHERE status = 'published' como anon.
--   [ ] INSERT INTO ratings (review_id, target_type, score, voter_token)
--       como anon.
--   [ ] Insertar el mismo (review_id, voter_token, target_type) dos veces
--       con distinto score usando upsert (ON CONFLICT) → actualiza el
--       score existente, NO crea una segunda fila (confirma el UNIQUE).
--   [ ] INSERT INTO comments (review_id, alias, content) como anon.
--   [ ] SELECT * FROM comments WHERE is_hidden = false como anon.
--   [ ] SELECT * FROM review_stats como anon → solo trae agregados de
--       reviews con status = 'published'.
--
-- DESPUÉS de crear la cuenta admin (migración aparte) y autenticada como
-- ella:
--   [ ] SELECT is_admin() → true.
--   [ ] INSERT INTO reviews (...) → funciona.
--   [ ] SELECT * FROM reviews WHERE status = 'draft' → sí las ve, incluidas
--       las propias sin publicar.
--   [ ] UPDATE comments SET is_hidden = true en un comentario ajeno →
--       funciona.
--   [ ] SELECT * FROM admins → ve su propia fila, ninguna otra (no debería
--       haber otras).
--
-- Verificación de updated_at:
--   [ ] Crear una reseña, anotar updated_at. Hacer un UPDATE cualquiera →
--       updated_at cambia solo. Un INSERT nuevo no dispara el trigger de
--       update (created_at y updated_at nacen iguales, vía default).
-- ============================================================================
