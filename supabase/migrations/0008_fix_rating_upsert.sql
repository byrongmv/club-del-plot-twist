-- ============================================================================
-- El Club del Plot Twist — 0008_fix_rating_upsert.sql
--
-- Corrige una regresión real de 0007_restrict_sensitive_columns.sql,
-- encontrada al verificar "calificar" en vivo después de aplicarla:
-- calificar (el upsert de submitRating contra `ratings`) empezó a fallar
-- con "permission denied for table ratings", incluso con
-- Prefer: return=minimal (así que NO era el problema de RETURNING que
-- documentaba 0007 — eso ya estaba bien resuelto).
--
-- La causa real: `INSERT ... ON CONFLICT (review_id, voter_token,
-- target_type) DO UPDATE` — así arma supabase-js el upsert() de
-- submitRating — exige privilegio SELECT sobre las columnas del target
-- del conflicto (es un requisito documentado de Postgres para ON
-- CONFLICT DO UPDATE, no algo específico de este proyecto). `voter_token`
-- es justo una de esas tres columnas, y 0007 le revocó el SELECT a
-- anon/authenticated — así que el UPSERT ya no podía ni detectar el
-- conflicto para decidir si insertar o actualizar.
--
-- Fix: la escritura pasa a una función SECURITY DEFINER (mismo patrón que
-- get_my_rating/get_comments_with_scores de 0007) — corre con privilegios
-- completos sobre la tabla, así que el ON CONFLICT interno funciona,
-- mientras que anon/authenticated siguen sin poder leer voter_token/
-- ip_hash directo por REST. No se toca la policy de INSERT/UPDATE
-- (ratings_insert_public / ratings_update_public, ambas `using (true)` /
-- `with check (true)`): sigue siendo tan público como antes, esto es
-- solo el MECANISMO de escritura, no quién puede escribir.
-- ============================================================================

create or replace function public.upsert_rating(
  p_review_id uuid,
  p_target_type text,
  p_score int,
  p_voter_token text,
  p_ip_hash text
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.ratings (review_id, target_type, score, voter_token, ip_hash)
  values (p_review_id, p_target_type, p_score, p_voter_token, p_ip_hash)
  on conflict (review_id, voter_token, target_type)
  do update set score = excluded.score, ip_hash = excluded.ip_hash
$$;


-- ============================================================================
-- ✅ VERIFICACIÓN — después de correr esto en el SQL Editor:
--   [ ] Calificar por primera vez (target_type nuevo para ese voter_token)
--       → se crea la fila.
--   [ ] Calificar DE NUEVO el mismo target (mismo voter_token) con otro
--       puntaje → actualiza la fila existente, no crea una segunda (el
--       UNIQUE (review_id, voter_token, target_type) sigue de pie).
--   [ ] get_my_rating con ese mismo voter_token → devuelve el score nuevo.
--   [ ] set role anon; select voter_token from ratings limit 1; reset role;
--       -- sigue fallando igual que con 0007. Esto no reabre nada.
-- ============================================================================
