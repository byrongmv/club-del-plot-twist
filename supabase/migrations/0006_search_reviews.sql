-- ============================================================================
-- El Club del Plot Twist — 0006_search_reviews.sql
--
-- Búsqueda del Header (título, autor, texto de la reseña). Elegida por
-- encima de full-text search (to_tsvector/to_tsquery) a propósito: esto es
-- un desplegable "as you type" — cuando alguien escribe "gab" a mitad de
-- "Gabriel" espera ver el resultado YA, sin esperar a la palabra completa.
-- ILIKE hace substring matching nativo (coincide con cualquier fragmento,
-- en cualquier posición); tsquery está pensado para palabras completas o
-- necesita sufijos ":*" para prefijos, y no aporta nada aquí — no hay
-- corpus grande que rankear, es un catálogo personal de una sola autora.
-- unaccent() para que "jose" encuentre "José" sin que quien busca tenga
-- que pensar en tildes.
--
-- 🔴 Seguridad (§4.2): el término de búsqueda entra como PARÁMETRO
-- TIPADO de la función (search_term text), nunca interpolado en el texto
-- de la sentencia SQL — así no hay manera de que el contenido del término
-- se reinterprete como SQL, sin importar qué escriba quien busca. Dentro
-- de la función si se arma un patrón con `||`, pero eso concatena
-- VALORES en tiempo de ejecución, no reescribe la consulta.
-- ============================================================================

-- Supabase recomienda instalar extensiones fuera de `public` (más fácil
-- de actualizar y de auditar qué expone cada schema).
create extension if not exists unaccent with schema extensions;

create or replace function public.search_published_reviews(search_term text)
returns table (
  id                uuid,
  slug              text,
  title             text,
  author            text,
  media_type        text,
  cover_image_url   text
)
language plpgsql
-- SECURITY INVOKER (el default: se omite la cláusula) a propósito, no
-- SECURITY DEFINER — a diferencia de is_admin() (0001_schema.sql), esta
-- función no necesita saltarse RLS: reviews_select_published_or_admin ya
-- deja ver las filas 'published' a cualquiera, que es exactamente lo que
-- hace falta. El WHERE de acá abajo es la razón real de que nunca
-- aparezca un borrador — ni siquiera para la propia Meli logueada, que sí
-- podría verlos vía RLS si esta función no filtrara por su cuenta: esta
-- es una búsqueda pública, no el panel de admin.
set search_path = public, extensions
stable
as $$
declare
  pattern text;
begin
  -- Escapa los comodines propios de LIKE/ILIKE (%, _, \) que el término
  -- pueda traer sin querer — si no, buscar "50%" o "a_b" los tomaría como
  -- comodines en vez de texto literal. Esto es corrección, no seguridad:
  -- el término nunca se interpola como SQL, con o sin escapar.
  pattern := '%' || replace(replace(replace(search_term, '\', '\\'), '%', '\%'), '_', '\_') || '%';

  return query
    select r.id, r.slug, r.title, r.author, r.media_type, r.cover_image_url
    from public.reviews r
    where r.status = 'published'
      and (
        unaccent(r.title) ilike unaccent(pattern)
        or unaccent(coalesce(r.author, '')) ilike unaccent(pattern)
        or unaccent(coalesce(r.review_text, '')) ilike unaccent(pattern)
      )
    order by r.published_at desc nulls last
    limit 8;
end;
$$;

-- Sin índice de por medio a propósito: esto es un catálogo personal de
-- una sola autora, no un corpus grande — un sequential scan sobre
-- `reviews` es instantáneo a esa escala. Si algún día esto crece mucho y
-- la búsqueda se siente lenta, el upgrade natural es un índice GIN con
-- pg_trgm sobre (unaccent(title) || ' ' || unaccent(coalesce(author,'')))
-- o similar — no antes de que haga falta.
