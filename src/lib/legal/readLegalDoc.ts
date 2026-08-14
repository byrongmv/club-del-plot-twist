import { readFileSync } from "node:fs";
import path from "node:path";

// Los .md son la fuente de verdad editable sin tocar componentes — se leen
// de disco en cada request (páginas force-dynamic, ver page.tsx), nunca se
// copian dentro del JSX.
const LEGAL_DIR = path.join(process.cwd(), "src", "lib", "legal");

export function readLegalDoc(filename: "privacidad.md" | "terminos.md"): string {
  return readFileSync(path.join(LEGAL_DIR, filename), "utf-8");
}
