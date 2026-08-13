import { z } from "zod";

// §4.5: "Zod en todos los inputs, sin excepción ... y los parámetros de
// las rutas dinámicas". El cliente de Supabase ya parametriza estas
// consultas — no hay inyección posible venga lo que venga en el id/slug —
// pero sin esto un id/slug con formato inválido igual llega hasta
// PostgREST y vuelve como un error genérico en vez de cortar temprano con
// un mensaje o un 404 claro.

// UUID de una fila (reviews.id, comments.id) — llega por un parámetro de
// ruta ([id]) o como argumento de una server action.
export const idSchema = z.uuid();

// Mismo alfabeto que produce slugify() (src/lib/slug.ts): minúsculas,
// números y guiones simples entre segmentos, sin guion al inicio/final.
export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

// Parámetros de consulta (?orden=, ?pagina=, ?estado=) — con .catch() en
// vez de rechazar: un valor ausente o inventado en la URL siempre tuvo un
// comportamiento por defecto seguro (antes vía un ternario a mano), esto
// solo lo vuelve explícito y formal en vez de cambiarlo.
export const reviewSortSchema = z
  .enum(["recientes", "calificacion", "comentarios"])
  .catch("recientes");

export const pageParamSchema = z.coerce.number().int().positive().catch(1);

export const commentFilterSchema = z
  .enum(["todos", "visibles", "ocultos"])
  .catch("todos");
