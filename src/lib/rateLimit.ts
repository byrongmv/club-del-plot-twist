import "server-only";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { requireEnv } from "@/lib/env";

// 🔴 server-only (§4.1): el token de Upstash es privado.
const redis = new Redis({
  url: requireEnv("UPSTASH_REDIS_REST_URL", process.env.UPSTASH_REDIS_REST_URL),
  token: requireEnv(
    "UPSTASH_REDIS_REST_TOKEN",
    process.env.UPSTASH_REDIS_REST_TOKEN,
  ),
});

// Un Ratelimit por regla de §3.7b/§4.4, cada uno con su propio prefijo de
// clave para no compartir contador entre reglas distintas.
export const commentsPerMinuteLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(3, "1 m"),
  prefix: "ratelimit:comments:min",
});

export const commentsPerHourLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "1 h"),
  prefix: "ratelimit:comments:hour",
});

export const ratingsPerMinuteLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "1 m"),
  prefix: "ratelimit:ratings:min",
});

export const loginPerMinuteLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 m"),
  prefix: "ratelimit:login:min",
});

// Por admin (user.id), no por IP como los demás — "10/hora por admin"
// (§4.4) es sobre la cuenta, no sobre la red desde la que sube.
export const coverUploadPerHourLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "1 h"),
  prefix: "ratelimit:cover:hour",
});
