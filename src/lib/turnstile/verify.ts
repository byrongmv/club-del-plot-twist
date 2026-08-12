import "server-only";
import { requireEnv } from "@/lib/env";

// 🔴 server-only (§4.1): la secret key nunca debe llegar al bundle del
// navegador. El import de "server-only" hace que el build falle de forma
// ruidosa si algún día un componente cliente importa este archivo por error.
const turnstileSecretKey = requireEnv(
  "TURNSTILE_SECRET_KEY",
  process.env.TURNSTILE_SECRET_KEY,
);

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const VERIFY_TIMEOUT_MS = 8000;

// Verificación del token EN EL SERVIDOR contra la API de Cloudflare (§3.7b).
// Nunca basta con que el widget se haya resuelto en el cliente: un bot
// puede saltarse el JS del navegador y enviar el formulario directamente.
//
// Nunca lanza: una red caída, un timeout o una respuesta rara de Cloudflare
// se tratan igual que un CAPTCHA no resuelto (false), nunca como una
// excepción — un throw aquí tumbaría la página completa en vez de dejar
// que el formulario muestre un error controlado (bug reportado en producción).
export async function verifyTurnstileToken(
  token: string,
  ip: string,
): Promise<boolean> {
  if (!token) return false;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS);

  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: turnstileSecretKey,
        response: token,
        remoteip: ip,
      }),
      signal: controller.signal,
    });

    if (!response.ok) return false;

    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch (err) {
    console.error("Turnstile verify falló (red, timeout o respuesta inválida):", err);
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
