import Link from "next/link";
import { Backdrop } from "../Backdrop";
import { Diagram } from "../Diagrams";
import { Icon } from "../Icon";
import { getNav, getNeighbours, type Doc } from "@/lib/docs";
import { DocEnhancer } from "./DocEnhancer";
import { DocsSidebar } from "./DocsSidebar";

export function DocPage({ doc }: { doc: Doc }) {
  const nav = getNav().map((s) => ({
    section: s.section,
    docs: s.docs.map((d) => ({ slug: d.slug, title: d.title, href: d.href })),
  }));
  const { prev, next } = getNeighbours(doc.slug);

  return (
    <div className="docs-shell">
      <Backdrop variant="docs" />
      <div className="container docs-grid">
        <DocsSidebar nav={nav} />

        <article className="doc-article">
          <div className="breadcrumb">
            <Link href="/docs/">Docs</Link> / {doc.section}
          </div>
          <h1>{doc.title}</h1>
          {doc.description && <p className="doc-lead">{doc.description}</p>}

          <div className="doc-body">
            {doc.blocks.map((b, i) =>
              b.kind === "diagram" ? (
                <Diagram key={i} name={b.name} />
              ) : (
                <div key={i} dangerouslySetInnerHTML={{ __html: b.html }} />
              ),
            )}
          </div>

          <nav className="doc-pager" aria-label="Previous and next">
            {prev ? (
              <Link href={prev.href} className="doc-pager-link">
                <small>Previous</small>
                <span>{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={next.href} className="doc-pager-link next">
                <small>Next</small>
                <span>
                  {next.title} <Icon name="arrow" size={15} />
                </span>
              </Link>
            )}
          </nav>
        </article>

        <aside className="docs-toc" aria-label="On this page">
          {doc.headings.length > 1 && (
            <>
              <p className="docs-nav-label">On this page</p>
              {doc.headings.map((h) => (
                <a key={h.id} href={`#${h.id}`} className={h.depth === 3 ? "sub" : undefined}>
                  {h.text}
                </a>
              ))}
            </>
          )}
        </aside>
      </div>
      <DocEnhancer />
    </div>
  );
}
