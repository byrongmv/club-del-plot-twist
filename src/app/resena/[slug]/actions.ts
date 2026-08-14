"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getClientIp, hashIp } from "@/lib/ipHash";
import { isBlocked } from "@/lib/moderation";
import { verifyTurnstileToken } from "@/lib/turnstile/verify";
import {
  commentsPerHourLimit,
  commentsPerMinuteLimit,
  ratingsPerMinuteLimit,
} from "@/lib/rateLimit";
import { idSchema } from "@/lib/paramsSchema";

const RATE_LIMIT_MESSAGE =
  "Estás yendo demasiado rápido. Espera un momento y vuelve a intentarlo.";

export type RatingState = { error: string | null };

// §4.5: submitRating se llama directamente desde un componente cliente
// (InteractiveStarRating), no vía un <form action>, así que estos 4
// argumentos son literalmente lo que sea que mande el navegador — el tipo
// TS de la firma no existe en runtime, cualquiera podría invocar este
// endpoint con otros valores. target_type y score ya tienen un CHECK en la
// base (0001_schema.sql) que los rechazaría igual, pero eso llega como un
// error genérico de Postgres; validar acá da un mensaje claro y corta
// antes de gastar la llamada a Upstash/Supabase.
const ratingInputSchema = z.object({
  reviewId: idSchema,
  targetType: z.enum(["pelicula", "resena"]),
  score: z.number().int().min(1).max(5),
  voterToken: z.string().trim().min(1),
});

export async function submitRating(
  reviewId: string,
  targetType: "pelicula" | "resena",
  score: number,
  voterToken: string,
): Promise<RatingState> {
  const parsed = ratingInputSchema.safeParse({
    reviewId,
    targetType,
    score,
    voterToken,
  });
  if (!parsed.success) {
    return { error: "No se pudo identificar tu voto. Recarga la página." };
  }

  // Todo lo que sigue toca red (Upstash, Supabase): nunca debe escapar como
  // excepción — un throw en una server action rompe el renderizado de toda
  // la página en vez de devolver un error al formulario (§3.7).
  try {
    const ip = await getClientIp();

    // Rate limiting (§3.7b, §4.4): 20/min por IP. Sin CAPTCHA aquí — uno
    // por voto sería insoportable; esto es lo que frena el abuso automatizado.
    const { success: withinLimit } = await ratingsPerMinuteLimit().limit(ip);
    if (!withinLimit) {
      return { error: RATE_LIMIT_MESSAGE };
    }

    const supabase = await createClient();
    const ipHash = hashIp(ip);

    // RPC en vez de un upsert directo (§4.2, 0008_fix_rating_upsert.sql):
    // INSERT ... ON CONFLICT (review_id, voter_token, target_type) DO
    // UPDATE exige SELECT sobre las columnas del conflicto — voter_token
    // es una de ellas, y ya no es legible por REST para anon/authenticated
    // (§3.8). La función hace el upsert adentro de la base, con permisos
    // completos; sigue siendo tan público como antes (mismas policies de
    // ratings), esto es solo el mecanismo de escritura.
    const { error } = await supabase.rpc("upsert_rating", {
      p_review_id: parsed.data.reviewId,
      p_target_type: parsed.data.targetType,
      p_score: parsed.data.score,
      p_voter_token: parsed.data.voterToken,
      p_ip_hash: ipHash,
    });

    if (error) {
      return { error: "No se pudo guardar tu calificación." };
    }

    return { error: null };
  } catch (err) {
    console.error("submitRating error:", err);
    return { error: "No se pudo guardar tu calificación. Intenta de nuevo." };
  }
}

const commentSchema = z.object({
  alias: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(30, "El nombre no puede pasar de 30 caracteres"),
  content: z
    .string()
    .trim()
    .min(1, "Escribe algo antes de enviar")
    .max(2000, "El comentario no puede pasar de 2000 caracteres"),
});

export type CommentState = {
  error: string | null;
  fieldErrors?: Record<string, string>;
  success?: boolean;
};

const MIN_SUBMIT_MS = 3000;

export async function submitComment(
  reviewId: string,
  slug: string,
  _prevState: CommentState,
  formData: FormData,
): Promise<CommentState> {
  // Honeypot (§3.7b): campo invisible que un humano nunca rellena. Si
  // viene con contenido es un bot — se descarta en silencio, sin decirle
  // qué lo delató y sin distinguirlo de un envío exitoso real.
  if (formData.get("website")) {
    return { error: null, success: true };
  }

  // Tiempo mínimo (§3.7b): rechaza envíos a menos de 3s de haber cargado
  // el formulario — un bot que rellena y envía al instante cae aquí.
  const loadedAt = Number(formData.get("loadedAt"));
  if (Number.isFinite(loadedAt) && Date.now() - loadedAt < MIN_SUBMIT_MS) {
    return { error: "Espera unos segundos antes de enviar." };
  }

  const parsed = commentSchema.safeParse({
    alias: formData.get("alias"),
    content: formData.get("content"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string") fieldErrors[field] = issue.message;
    }
    return { error: "Revisa los campos marcados.", fieldErrors };
  }

  // Todo lo que sigue toca red (Upstash, Cloudflare, Supabase): nunca debe
  // escapar como excepción. Un throw en una server action rompe el
  // renderizado de toda la página ("This page couldn't load") en vez de
  // devolver un error al formulario — y con eso se pierde el texto que
  // escribió la persona, justo lo que §3.7 prohíbe.
  try {
    const ip = await getClientIp();

    // Rate limiting (§3.7b, §4.4): 3/min y 20/hora por IP. Antes que el
    // CAPTCHA porque es más barato (Redis) que una llamada a la API de
    // Cloudflare, y protege el endpoint aunque el token sí sea válido.
    const [{ success: withinMinute }, { success: withinHour }] =
      await Promise.all([
        commentsPerMinuteLimit().limit(ip),
        commentsPerHourLimit().limit(ip),
      ]);
    if (!withinMinute || !withinHour) {
      return { error: RATE_LIMIT_MESSAGE };
    }

    // Turnstile (§3.7b): verificación EN EL SERVIDOR contra la API de
    // Cloudflare. Nunca basta con que el widget se haya resuelto en el
    // cliente — un bot puede saltarse el JS del navegador y enviar el
    // formulario directamente sin haber resuelto nada. verifyTurnstileToken
    // nunca lanza (ver turnstile/verify.ts): una red caída cuenta como
    // CAPTCHA no resuelto, no como error del servidor.
    const turnstileToken = formData.get("cf-turnstile-response");
    const captchaOk =
      typeof turnstileToken === "string" &&
      turnstileToken.length > 0 &&
      (await verifyTurnstileToken(turnstileToken, ip));
    if (!captchaOk) {
      return {
        error:
          "No pudimos verificar que eres una persona. Vuelve a intentarlo.",
      };
    }

    // §3.7: el filtro de moderación es SOLO para comentarios de visitantes,
    // nunca para el texto de la reseña que escribe Meli.
    if (isBlocked(parsed.data.content)) {
      return {
        error:
          "Tu comentario incluye lenguaje que no permitimos aquí. Ajústalo e inténtalo de nuevo.",
      };
    }

    const supabase = await createClient();
    const ipHash = hashIp(ip);

    // Antispam adicional sin servicios externos (§3.7b): mismo texto exacto
    // ya publicado en esta reseña.
    const { data: duplicate } = await supabase
      .from("comments")
      .select("id")
      .eq("review_id", reviewId)
      .eq("content", parsed.data.content)
      .maybeSingle();

    if (duplicate) {
      return { error: "Ese comentario ya está publicado." };
    }

    // §3.2 (0005): se guarda para poder mostrar, junto al alias, las
    // estrellas que esta misma persona le dio a la obra — nunca se expone
    // tal cual, ver el comentario en la migración.
    const voterToken = formData.get("voterToken");

    const { error } = await supabase.from("comments").insert({
      review_id: reviewId,
      alias: parsed.data.alias,
      content: parsed.data.content,
      ip_hash: ipHash,
      voter_token:
        typeof voterToken === "string" && voterToken ? voterToken : null,
    });

    if (error) {
      return { error: "No se pudo publicar tu comentario. Intenta de nuevo." };
    }

    revalidatePath(`/resena/${slug}`);
    return { error: null, success: true };
  } catch (err) {
    console.error("submitComment error:", err);
    return {
      error:
        "Algo salió mal al publicar tu comentario. Intenta de nuevo en unos segundos.",
    };
  }
}

export async function toggleCommentHidden(
  commentId: string,
  currentlyHidden: boolean,
  slug: string,
) {
  const supabase = await createClient();

  // Protegido por la policy comments_update_admin_only (§4.2): si quien
  // llama esto no es is_admin(), RLS simplemente no actualiza ninguna
  // fila. El botón que dispara esto solo se renderiza cuando isAdmin es
  // true, así que esto es defensa en profundidad, no la única barrera.
  const { error } = await supabase
    .from("comments")
    .update({ is_hidden: !currentlyHidden })
    .eq("id", commentId);

  if (error) {
    throw new Error(`No se pudo actualizar el comentario: ${error.message}`);
  }

  revalidatePath(`/resena/${slug}`);
}
