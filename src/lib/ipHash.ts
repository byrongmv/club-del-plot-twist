import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

// 🔴 ip_hash se calcula SIEMPRE aquí, en el servidor, a partir de la IP
// real de la petición — nunca se acepta un valor de ip_hash enviado por
// el cliente (§4.2). Estas dos funciones son el único lugar del proyecto
// que debe tocar la IP real.

function getSalt(): string {
  const salt = process.env.IP_HASH_SALT;
  if (!salt) {
    throw new Error(
      "Falta la variable de entorno IP_HASH_SALT. Revisa .env.local (ver .env.example).",
    );
  }
  return salt;
}

export async function getClientIp(): Promise<string> {
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }
  return requestHeaders.get("x-real-ip") ?? "unknown";
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${ip}${getSalt()}`).digest("hex");
}
