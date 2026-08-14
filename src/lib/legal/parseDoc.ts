export type ParsedLegalDoc = {
  title: string;
  version: string;
  body: string;
};

// Los .md llevan un bloque inicial fijo (# Título, línea en negrita con el
// nombre del sitio, línea "Versión ...", luego el primer `---`) antes de
// las secciones numeradas. Se separa aquí para poder mostrar título y
// fecha de versión con su propio estilo (PageHeader-like) en vez de
// dejarlos como un párrafo más — el resto (`body`) es lo único que se le
// pasa a ReactMarkdown, así el índice (toc.ts) tampoco lo confunde con una
// sección.
export function parseLegalDoc(markdown: string): ParsedLegalDoc {
  const separatorIndex = markdown.indexOf("\n---\n");
  const front = separatorIndex === -1 ? markdown : markdown.slice(0, separatorIndex);
  const body =
    separatorIndex === -1 ? "" : markdown.slice(separatorIndex + 5).trim();

  const titleMatch = /^#\s+(.+)$/m.exec(front);
  const versionMatch = /^Versión.+$/m.exec(front);

  return {
    title: titleMatch?.[1]?.trim() ?? "",
    version: versionMatch?.[0]?.trim() ?? "",
    body,
  };
}
