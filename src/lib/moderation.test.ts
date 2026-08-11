import { test } from "node:test";
import assert from "node:assert/strict";
import { isBlocked, normalizeWord } from "./moderation.ts";

test("normaliza leetspeak: t0nt0 -> tonto", () => {
  assert.equal(normalizeWord("t0nt0"), "tonto");
});

test("normaliza separadores intercalados: t-o-n-t-o -> tonto", () => {
  assert.equal(normalizeWord("t-o-n-t-o"), "tonto");
});

test("normaliza mayúsculas intercaladas + repetidos: tOoOnto -> tonto", () => {
  assert.equal(normalizeWord("tOoOnto"), "tonto");
});

test("detecta t0nt0 dentro de una frase", () => {
  assert.equal(isBlocked("eres un t0nt0"), true);
});

test("detecta t-o-n-t-o dentro de una frase", () => {
  assert.equal(isBlocked("no seas t-o-n-t-o por favor"), true);
});

test("detecta tOoOnto dentro de una frase", () => {
  assert.equal(isBlocked("que tOoOnto eres"), true);
});

test("NO detecta una palabra inocente que contiene un término bloqueado como subcadena", () => {
  // "disputa" contiene "puta" pero es una palabra completa distinta.
  assert.equal(isBlocked("tuvimos una disputa amistosa"), false);
  // "tontería" contiene "tont" pero no es exactamente "tonto"/"tonta".
  assert.equal(isBlocked("qué tontería más grande"), false);
});

test("no bloquea texto limpio", () => {
  assert.equal(
    isBlocked("me encantó esta reseña, muy bien escrita"),
    false,
  );
});

test("detecta el término aunque esté pegado a puntuación real", () => {
  assert.equal(isBlocked("qué tonto,en serio"), true);
  assert.equal(isBlocked("tonto."), true);
});
