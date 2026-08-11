-- ============================================================================
-- El Club del Plot Twist — 0003_storage.sql
-- Políticas RLS del bucket `covers` (§4.3). NO crea el bucket — eso se hace
-- a mano en el panel de Storage (instrucciones al final de este archivo).
--
-- `storage.objects` ya viene con RLS activado por defecto en todo proyecto
-- de Supabase, así que este archivo no necesita (ni puede, sin ser dueño de
-- la tabla) un ALTER TABLE ... ENABLE ROW LEVEL SECURITY propio — solo
-- agrega las políticas.
--
-- Pégalo en el SQL Editor de Supabase DESPUÉS de crear el bucket a mano.
-- ============================================================================

create policy "covers_select_public"
  on storage.objects
  for select
  using (bucket_id = 'covers');

create policy "covers_insert_admin_only"
  on storage.objects
  for insert
  with check (bucket_id = 'covers' and public.is_admin());

create policy "covers_update_admin_only"
  on storage.objects
  for update
  using (bucket_id = 'covers' and public.is_admin())
  with check (bucket_id = 'covers' and public.is_admin());

create policy "covers_delete_admin_only"
  on storage.objects
  for delete
  using (bucket_id = 'covers' and public.is_admin());


-- ============================================================================
-- ✅ CONFIGURACIÓN MANUAL — Dashboard de Supabase → Storage
--
--   [ ] Crear un bucket nuevo llamado exactamente `covers`.
--   [ ] Marcarlo como "Public bucket" (lectura pública directa por URL).
--   [ ] "File size limit": 2 MB (2097152 bytes, o "2MB" si el campo lo
--       acepta en esa unidad).
--   [ ] "Allowed MIME types": image/jpeg, image/png, image/webp
--       (exactamente esas tres, separadas por coma si el campo lo pide así).
--
-- Estos tres límites viven en la fila del bucket (storage.buckets), no en
-- las policies de arriba — por eso se configuran ahí y no en este SQL.
--
-- Verificación después de crear el bucket y correr este archivo:
--   [ ] Subir una imagen de prueba > 2 MB como admin → debe rechazarla el
--       propio Storage (antes de llegar a las policies).
--   [ ] Subir un .pdf o .gif como admin → debe rechazarlo por MIME type.
--   [ ] Subir una imagen válida como admin → funciona.
--   [ ] Acceder a la URL pública de esa imagen sin sesión → funciona (bucket
--       público + policy de SELECT).
-- ============================================================================
