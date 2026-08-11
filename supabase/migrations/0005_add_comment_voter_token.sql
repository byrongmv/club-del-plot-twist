-- ============================================================================
-- El Club del Plot Twist — 0005_add_comment_voter_token.sql
--
-- Añade voter_token a comments para poder mostrar, junto al alias de un
-- comentario, las estrellas que esa misma persona le dio a la obra (§3.2,
-- mejoras de UX en /resena/[slug]). Nullable: no rompe los comentarios que
-- ya existen sin este dato.
--
-- ⚠️ voter_token nunca se expone al cliente tal cual — el servidor lo usa
-- solo internamente para emparejar cada comentario con su fila de
-- `ratings` (mismo voter_token, mismo review_id, target_type='pelicula') y
-- construye a partir de eso un número (la puntuación) que sí es seguro
-- mostrar. No se selecciona esta columna en ninguna consulta que llegue a
-- un componente cliente.
-- ============================================================================

alter table public.comments
  add column voter_token text;
