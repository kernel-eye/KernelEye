import fs from "node:fs";
import path from "node:path";
import { Marked, type Tokens } from "marked";
import { diagrams, type DiagramName } from "@/components/Diagrams";

/**
 * Documentation lives in src/content/docs/*.md and is rendered at build time (static export).
 * Front matter: title, description, section, order. The file name is the URL slug.
 * A line `:::diagram NAME` embeds one of the site diagrams (src/components/Diagrams.tsx).
 */

const DIR = path.join(process.cwd(), "src", "content", "docs");

export const SECTIONS = ["Getting started", "Concepts", "Features", "Operations", "Reference"] as const;
/** The doc shown at /docs/. */
export const HOME_SLUG = "introduction";

export interface DocMeta {
  slug: string;
  title: string;
  description: string;
  section: string;
  order: number;
  href: string;
}

export interface Heading {
  id: string;
  text: string;
  depth: 2 | 3;
}

export type DocBlock = { kind: "html"; html: string } | { kind: "diagram"; name: DiagramName };

export interface Doc extends DocMeta {
  blocks: DocBlock[];
  headings: Heading[];
}

function parseFrontMatter(raw: string) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  const data: Record<string, string> = {};
  if (!m) return { data, body: raw };
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    data[line.slice(0, i).trim()] = line
      .slice(i + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
  }
  return { data, body: raw.slice(m[0].length) };
}

export const docHref = (slug: string) => (slug === HOME_SLUG ? "/docs/" : `/docs/${slug}/`);

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

let cache: DocMeta[] | null = null;

export function getAllDocs(): DocMeta[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  if (!fs.existsSync(DIR)) return [];
  const docs = fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const slug = f.replace(/\.md$/, "");
      const { data } = parseFrontMatter(fs.readFileSync(path.join(DIR, f), "utf8"));
      return {
        slug,
        title: data.title || slug,
        description: data.description || "",
        section: data.section || "Reference",
        order: Number(data.order) || 99,
        href: docHref(slug),
      };
    });
  const rank = (s: string) => {
    const i = (SECTIONS as readonly string[]).indexOf(s);
    return i < 0 ? SECTIONS.length : i;
  };
  docs.sort((a, b) => rank(a.section) - rank(b.section) || a.order - b.order || a.title.localeCompare(b.title));
  cache = docs;
  return docs;
}

export function getNav() {
  const all = getAllDocs();
  const sections = [...new Set(all.map((d) => d.section))];
  return sections.map((s) => ({ section: s, docs: all.filter((d) => d.section === s) }));
}

/** Turn a link written for GitHub (`./install-helm.md`, `install-helm.md#x`) into a site URL. */
function siteLink(href: string) {
  const m = /^(?:\.\/)?([a-z0-9-]+)\.md(#.*)?$/i.exec(href);
  return m ? `${docHref(m[1])}${m[2] ?? ""}` : href;
}

function render(body: string, headings: Heading[], seen: Map<string, number>) {
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const html = this.parser.parseInline(tokens);
        let id = slugify(html) || "section";
        const n = seen.get(id) ?? 0;
        seen.set(id, n + 1);
        if (n) id = `${id}-${n}`;
        if (depth === 2 || depth === 3) headings.push({ id, text: html.replace(/<[^>]+>/g, ""), depth });
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true">#</a>${html}</h${depth}>\n`;
      },
      code({ text, lang }: Tokens.Code) {
        const language = (lang || "").split(/\s/)[0];
        return (
          `<figure class="code-block"><figcaption><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>` +
          `<span class="code-title"></span>${language ? `<span class="code-lang">${escapeHtml(language)}</span>` : ""}` +
          `<button type="button" class="code-copy" data-copy>Copy</button></figcaption>` +
          `<pre><code>${escapeHtml(text)}</code></pre></figure>\n`
        );
      },
      table(token: Tokens.Table) {
        const cell = (c: Tokens.TableCell, tag: string, i: number) => {
          const align = token.align[i];
          return `<${tag}${align ? ` style="text-align:${align}"` : ""}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        };
        const head = `<tr>${token.header.map((c, i) => cell(c, "th", i)).join("")}</tr>`;
        const rows = token.rows.map((r) => `<tr>${r.map((c, i) => cell(c, "td", i)).join("")}</tr>`).join("");
        return `<div class="doc-table"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div>\n`;
      },
      link({ href, title, tokens }: Tokens.Link) {
        const text = this.parser.parseInline(tokens);
        const url = siteLink(href);
        const external = /^https?:\/\//.test(url);
        return `<a href="${escapeHtml(url)}"${title ? ` title="${escapeHtml(title)}"` : ""}${
          external ? ' target="_blank" rel="noreferrer"' : ""
        }>${text}</a>`;
      },
      blockquote({ tokens }: Tokens.Blockquote) {
        const inner = this.parser.parse(tokens);
        const kind = /^<p><strong>(Warning|Caution|Important)/i.test(inner) ? "warn" : "note";
        return `<aside class="callout ${kind}">${inner}</aside>\n`;
      },
    },
  });
  return marked.parse(body, { async: false }) as string;
}

export function getDoc(slug: string): Doc | null {
  const meta = getAllDocs().find((d) => d.slug === slug);
  if (!meta) return null;
  const { body } = parseFrontMatter(fs.readFileSync(path.join(DIR, `${slug}.md`), "utf8"));
  const headings: Heading[] = [];
  const blocks: DocBlock[] = [];
  const seen = new Map<string, number>();
  // Split on diagram directives, render the Markdown between them.
  const parts = body.split(/^:::diagram\s+([a-z-]+)\s*$/m);
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      if (part in diagrams) blocks.push({ kind: "diagram", name: part as DiagramName });
      return;
    }
    if (part.trim()) blocks.push({ kind: "html", html: render(part, headings, seen) });
  });
  return { ...meta, blocks, headings };
}

/** Previous and next docs in reading order. */
export function getNeighbours(slug: string) {
  const all = getAllDocs();
  const i = all.findIndex((d) => d.slug === slug);
  return { prev: i > 0 ? all[i - 1] : null, next: i >= 0 && i < all.length - 1 ? all[i + 1] : null };
}
