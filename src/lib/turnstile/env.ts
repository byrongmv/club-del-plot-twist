import { requireEnv } from "@/lib/env";

// Pública por diseño (§3.7b): el widget la necesita en el navegador para
// renderizarse. La secret key correspondiente vive solo en verify.ts,
// server-only — nunca en este archivo.
export const turnstileSiteKey = requireEnv(
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
);
