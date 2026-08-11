import { BLOCKED_TERMS } from "./moderationTerms.ts";

// 🔴 Este filtro es SOLO para comentarios de visitantes (§3.7). Nunca se
// aplica al texto de la reseña que escribe Meli — ella puede necesitar
// citar lenguaje fuerte legítimamente.

const LEETSPEAK_MAP: Record<string, string> = {
  "3": "e",
  "0": "o",
  // ponytail: "1" es ambiguo (i/l en el enunciado); "i" es la sustitución
  // real más común ("id10t"). No cubre el caso "1" = "l" — si hace falta,
  // ampliar a una clase de caracteres en el match en vez de un reemplazo
  // fijo.
  "1": "i",
  "4": "a",
  "@": "a",
  "$": "s",
  "5": "s",
};

// Separadores usados para partir una palabra y evadir el filtro
// ("t-o-n-t-o"). Se quitan SOLO dentro de un token ya delimitado por
// espacios/puntuación real — nunca se usan como límite de palabra.
const INTERNAL_SEPARATOR_REGEX = /[-_.]/g;

// Límites reales entre palabras: espacio y puntuación de oración común.
const TOKEN_SPLIT_REGEX = /[\s,;:!?()[\]{}"'¿¡]+/;

const LEETSPEAK_REGEX = /[30145@$]/g;

export function normalizeWord(word: string): string {
  let normalized = word.toLowerCase();
  normalized = normalized.normalize("NFD").replace(/[̀-ͯ]/g, ""); // quitar tildes
  normalized = normalized.replace(INTERNAL_SEPARATOR_REGEX, ""); // t-o-n-t-o -> tonto
  normalized = normalized.replace(
    LEETSPEAK_REGEX,
    (char) => LEETSPEAK_MAP[char] ?? char,
  );
  normalized = normalized.replace(/(.)\1+/g, "$1"); // hoooola -> hola
  return normalized;
}

const NORMALIZED_BLOCKED_TERMS = new Set(BLOCKED_TERMS.map(normalizeWord));

// Coincidencia por palabra completa: se tokeniza el texto y se compara
// cada palabra normalizada contra el set, nunca con .includes() sobre el
// texto completo — así "disputa" no coincide con "puta".
export function isBlocked(text: string): boolean {
  const tokens = text.split(TOKEN_SPLIT_REGEX).filter(Boolean);
  return tokens.some((token) => NORMALIZED_BLOCKED_TERMS.has(normalizeWord(token)));
}
