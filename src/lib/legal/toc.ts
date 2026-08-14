import GithubSlugger from "github-slugger";
import { defaultSchema } from "rehype-sanitize";

export type TocEntry = {
  id: string;
  text: string;
  level: 2 | 3;
};

// rehype-sanitize (defaultSchema) antepone clobberPrefix a "id" porque está
// en su lista `clobber` — mitigación real de DOM clobbering, no un detalle
// a desactivar. Leído del propio schema (no copiado a mano) para que si
// ese valor cambia algún día, el índice lo siga automáticamente: sin esto,
// los enlaces del índice apuntarían a anclas que ya no existen en el DOM.
const CLOBBER_PREFIX = defaultSchema.clobberPrefix ?? "";

// Genera los mismos ids que la combinación rehype-slug + rehype-sanitize le
// pondrá a los encabezados al renderizar (misma librería, misma instancia
// nueva por documento — ver LegalDocument.tsx), para que los enlaces del
// índice apunten a anclas que de verdad existen en el DOM.
export function extractToc(body: string): TocEntry[] {
  const slugger = new GithubSlugger();
  const entries: TocEntry[] = [];

  for (const line of body.split("\n")) {
    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const text = match[2].trim();
    entries.push({ id: `${CLOBBER_PREFIX}${slugger.slug(text)}`, text, level });
  }

  return entries;
}
