import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { parseLegalDoc } from "@/lib/legal/parseDoc";
import { extractToc } from "@/lib/legal/toc";

// §4.5: nunca dangerouslySetInnerHTML. react-markdown parsea a un árbol de
// React de verdad — rehype-sanitize (defaultSchema, sin modificar: "id" ya
// está en su lista blanca de atributos comodín, verificado contra
// hast-util-sanitize) es la barrera contra HTML/scripts colados en el
// markdown, aunque hoy solo lo edite la administradora.
const markdownComponents: Components = {
  h2: ({ node: _node, ...props }) => (
    <h2
      className="mt-14 scroll-mt-24 font-display text-2xl text-cream"
      {...props}
    />
  ),
  h3: ({ node: _node, ...props }) => (
    <h3
      className="mt-8 scroll-mt-24 font-display text-lg text-gold"
      {...props}
    />
  ),
  p: ({ node: _node, ...props }) => (
    <p className="mt-4 leading-loose text-cream/90" {...props} />
  ),
  strong: ({ node: _node, ...props }) => (
    <strong className="text-cream" {...props} />
  ),
  a: ({ node: _node, href, ...props }) => (
    <a
      href={href}
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
      className="text-gold underline decoration-gold/30 underline-offset-2 transition-colors duration-300 hover:decoration-gold"
      {...props}
    />
  ),
  ul: ({ node: _node, ...props }) => (
    <ul className="mt-4 list-disc space-y-2 pl-5 marker:text-gold/60" {...props} />
  ),
  ol: ({ node: _node, ...props }) => (
    <ol className="mt-4 list-decimal space-y-2 pl-5 marker:text-gold/60" {...props} />
  ),
  li: ({ node: _node, ...props }) => (
    <li className="leading-relaxed text-cream/90" {...props} />
  ),
  hr: () => <div className="my-10 h-px bg-line" />,
  table: ({ node: _node, ...props }) => (
    <div className="mt-6 overflow-x-auto rounded-soft border border-line">
      <table className="w-full min-w-[480px] border-collapse text-sm" {...props} />
    </div>
  ),
  thead: ({ node: _node, ...props }) => (
    <thead className="bg-surface" {...props} />
  ),
  th: ({ node: _node, ...props }) => (
    <th
      className="border-b border-line px-4 py-2.5 text-left text-xs tracking-wide text-sand uppercase"
      {...props}
    />
  ),
  td: ({ node: _node, ...props }) => (
    <td
      className="border-b border-line/60 px-4 py-3 align-top text-sm text-cream/90"
      {...props}
    />
  ),
};

export default function LegalDocument({ markdown }: { markdown: string }) {
  const { title, version, body } = parseLegalDoc(markdown);
  const toc = extractToc(body);

  return (
    <div className="mx-auto max-w-prose pb-20">
      <h1 className="font-display text-4xl text-cream">
        {title} <span className="text-gold">✦</span>
      </h1>
      {version && <p className="mt-2 text-sm text-sand">{version}</p>}

      <nav
        aria-label="Índice de secciones"
        className="mt-8 rounded-card border border-line bg-surface/50 px-6 py-5"
      >
        <p className="text-xs tracking-widest text-sand uppercase">Índice</p>
        <ul className="mt-3 space-y-1.5 text-sm">
          {toc.map((entry) => (
            <li key={entry.id} className={entry.level === 3 ? "ml-4" : undefined}>
              <Link
                href={`#${entry.id}`}
                className="text-sand transition-colors duration-300 hover:text-gold"
              >
                {entry.text}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-4">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeSlug, [rehypeSanitize, defaultSchema]]}
          components={markdownComponents}
        >
          {body}
        </ReactMarkdown>
      </div>
    </div>
  );
}
