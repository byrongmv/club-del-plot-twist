-- ============================================================================
-- El Club del Plot Twist — 0004_add_review_author.sql
--
-- 🆕 CAMBIO NO PEDIDO EXPLÍCITAMENTE EN §3.2 — LEE ESTO ANTES DE CORRERLO.
--
-- El formulario de nueva reseña pide "Autor o director" como campo propio,
-- pero la tabla `reviews` de §3.2 no tiene columna para eso — `display_name`
-- es el alias que Meli elige para SÍ MISMA en esa reseña, no el autor del
-- libro ni el director de la película. Sin esta columna no hay dónde
-- guardar ese dato. Agrego `author`, nullable (igual que `display_name`,
-- `cover_image_url`, `admin_rating` y `review_text` en 0001_schema.sql) para
-- no romper la posibilidad de guardar un borrador incompleto más adelante.
--
-- Si prefieres otro nombre o modelarlo distinto, este archivo es fácil de
-- editar antes de correrlo — nada más depende todavía de que se llame
-- `author`.
-- ============================================================================

alter table public.reviews
  add column author text;
