// Lista de arranque de insultos comunes en español latinoamericano — a
// propósito corta, no exhaustiva (§3.7). Fácil de editar: un término por
// línea, en minúsculas y con tilde si la lleva normalmente (moderation.ts
// se encarga de normalizar acentos, mayúsculas y leetspeak antes de
// comparar, así que no hace falta escribir variantes aquí).
//
// Solo palabras sueltas: la coincidencia es por palabra completa, no por
// frase. "hijo de puta" no se detecta como frase todavía — sería un
// falso positivo bloquear "hijo" o "puta" sueltos en cualquier contexto.
//
// A propósito NO incluye insultos identitarios/discriminatorios (por
// orientación, género, origen, etc.) — esa lista merece su propia
// curación cuidadosa, no meterla de paso aquí.
export const BLOCKED_TERMS: string[] = [
  "idiota",
  "estúpido",
  "estúpida",
  "imbécil",
  "tonto",
  "tonta",
  "pendejo",
  "pendeja",
  "cabrón",
  "cabrona",
  "mierda",
  "puto",
  "puta",
  "baboso",
  "babosa",
  "gilipollas",
];
