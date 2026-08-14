import "server-only";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { requireEnv } from "@/lib/env";

// 🔴 server-only (§4.1): el token de Upstash es privado.
//
// 🔴 Todo lo de abajo se construye de forma perezosa (al primer .limit()
// llamado), no al evaluar el módulo (§4.1): en Vercel, una variable
// marcada "Sensitive" solo existe en tiempo de petición, no durante el
// build, y este archivo se importa desde Server Actions que a su vez
// importan páginas — evaluar `new Redis(...)` al import revienta el build.
let redis: Redis | undefined;

function getRedis(): Redis {
  if (!redis) {
    redis = new Redis({
      url: requireEnv("UPSTASH_REDIS_REST_URL", process.env.UPSTASH_REDIS_REST_URL),
      token: requireEnv(
        "UPSTASH_REDIS_REST_TOKEN",
        process.env.UPSTASH_REDIS_REST_TOKEN,
      ),
    });
  }
  return redis;
}

// Un Ratelimit por regla de §3.7b/§4.4, cada uno con su propio prefijo de
// clave para no compartir contador entre reglas distintas. Cada export es
// una función que memoiza su instancia en el primer uso, no el objeto
// directamente — mismo motivo que getRedis().
function lazyRatelimit(build: (redis: Redis) => Ratelimit): () => Ratelimit {
  let instance: Ratelimit | undefined;
  return () => {
    if (!instance) instance = build(getRedis());
    return instance;
  };
}

export const commentsPerMinuteLimit = lazyRatelimit(
  (redis) =>
    new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, "1 m"),
      prefix: "ratelimit:comments:min",
    }),
);

export const commentsPerHourLimit = lazyRatelimit(
  (redis) =>
    new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, "1 h"),
      prefix: "ratelimit:comments:hour",
    }),
);

export const ratingsPerMinuteLimit = lazyRatelimit(
  (redis) =>
    new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, "1 m"),
      prefix: "ratelimit:ratings:min",
    }),
);

export const loginPerMinuteLimit = lazyRatelimit(
  (redis) =>
    new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "1 m"),
      prefix: "ratelimit:login:min",
    }),
);

// Por admin (user.id), no por IP como los demás — "10/hora por admin"
// (§4.4) es sobre la cuenta, no sobre la red desde la que sube.
export const coverUploadPerHourLimit = lazyRatelimit(
  (redis) =>
    new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "1 h"),
      prefix: "ratelimit:cover:hour",
    }),
);
