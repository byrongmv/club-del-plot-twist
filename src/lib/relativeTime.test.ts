import { test } from "node:test";
import assert from "node:assert/strict";
import { formatRelativeTime } from "./relativeTime.ts";

const NOW = new Date("2026-08-12T12:00:00.000Z").getTime();

test("hace menos de un minuto", () => {
  assert.equal(
    formatRelativeTime(new Date(NOW - 30_000).toISOString(), NOW),
    "Hace un momento",
  );
});

test("hace minutos", () => {
  assert.equal(
    formatRelativeTime(new Date(NOW - 5 * 60_000).toISOString(), NOW),
    "Hace 5 minutos",
  );
});

test("hace horas", () => {
  assert.equal(
    formatRelativeTime(new Date(NOW - 2 * 3_600_000).toISOString(), NOW),
    "Hace 2 horas",
  );
});

test("hace 1 día dice 'Ayer' (numeric: auto es más natural en español)", () => {
  assert.equal(
    formatRelativeTime(new Date(NOW - 25 * 3_600_000).toISOString(), NOW),
    "Ayer",
  );
});
