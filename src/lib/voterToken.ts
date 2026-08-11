const STORAGE_KEY = "plotTwistVoterToken";

// UUID generado en el navegador y guardado en localStorage (§3.2). Se
// pierde al limpiar el navegador — es una limitación aceptada, no un bug
// (ver la advertencia en CLAUDE.md §3.2 sobre el voto anónimo).
export function getVoterToken(): string {
  if (typeof window === "undefined") return "";

  const existing = window.localStorage.getItem(STORAGE_KEY);
  if (existing) return existing;

  const token = crypto.randomUUID();
  window.localStorage.setItem(STORAGE_KEY, token);
  return token;
}
