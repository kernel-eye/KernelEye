import { Backdrop } from "@/components/Backdrop";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { features, getFeature } from "@/lib/features";
import { Diagram, type DiagramName } from "@/components/Diagrams";

const featureDiagram: Record<string, DiagramName> = {
  metrics: "node-view",
  scaling: "scaling-loop",
  routing: "routing",
  extensions: "spi",
  coordination: "coordination",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return features.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const f = getFeature(slug);
  return f ? { title: f.name, description: f.summary } : {};
}

export default async function FeaturePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = getFeature(slug);
  if (!f) notFound();

  const idx = features.findIndex((x) => x.slug === f.slug);
  const next = features[(idx + 1) % features.length];

  return (
    <>
      <section className="page-hero">
        <Backdrop variant="page" />
        <div className="container">
          <div className="breadcrumb">
            <Link href="/">Home</Link> / <Link href="/#features">Features</Link> / {f.name}
          </div>
          <div className="hero-icon">
            <Icon name={f.icon} size={28} />
          </div>
          <span className="kicker">
            {f.name}
          </span>
          <h1>{f.headline}</h1>
          <p>{f.intro}</p>
          <div className="hero-ctas" style={{ marginTop: 28 }}>
            <Link href="/get-started/" className="btn btn-primary">
              Install it <Icon name="arrow" size={18} />
            </Link>
            {f.docs[0] && (
              <Link href={f.docs[0].href} className="btn btn-ghost">
                <Icon name="book" size={18} /> Read the docs
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="kicker">Capabilities</span>
            <h2>What you get</h2>
          </div>
          <div className="grid-3">
            {f.highlights.map((h) => (
              <div key={h.title} className="card">
                <h3>{h.title}</h3>
                <p>{h.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {featureDiagram[f.slug] && (
        <section className="section section-soft">
          <div className="container">
            <div className="section-head">
              <span className="kicker">Diagram</span>
              <h2>How it fits together</h2>
            </div>
            <Diagram name={featureDiagram[f.slug]} />
          </div>
        </section>
      )}

      {f.parts && (
        <section className="section section-soft">
          <div className="container">
            <div className="section-head">
              <span className="kicker">In detail</span>
              <h2>What each part does, and how to use it</h2>
            </div>
            <div className="parts">
              {f.parts.map((part) => (
                <div key={part.title} className="card part-card">
                  <div className="usecase-head">
                    <span className="card-icon" style={{ margin: 0 }}>
                      <Icon name={part.icon} />
                    </span>
                    <h3 style={{ margin: 0 }}>{part.title}</h3>
                  </div>
                  <h4 className="part-label">What it does</h4>
                  <p>{part.what}</p>
                  <h4 className="part-label">How to use it</h4>
                  <ol className="steps">
                    {part.how.map((s) => (
                      <li key={s}>
                        <p style={{ margin: 0, color: "var(--text)" }}>{s}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className={`section${f.parts ? "" : " section-soft"}`}>
        <div className="container grid-2" style={{ alignItems: "start", gap: 48 }}>
          <div>
            <span className="kicker">How it works</span>
            <h2>Under the hood</h2>
            <ol className="steps" style={{ marginTop: 28 }}>
              {f.steps.map((s) => (
                <li key={s}>
                  <p style={{ margin: 0, color: "var(--text)" }}>{s}</p>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <span className="kicker">Documentation</span>
            <h2>Go deeper</h2>
            <div style={{ display: "grid", gap: 12, marginTop: 28 }}>
              {f.docs.map((d) => (
                <Link key={d.href} href={d.href} className="doc-link">
                  <span className="card-icon">
                    <Icon name="book" size={18} />
                  </span>
                  <span>
                    <strong>{d.label}</strong>
                    <small>Documentation</small>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Link href={`/features/${next.slug}/`} className="card" style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
            <span className="card-icon" style={{ margin: 0 }}>
              <Icon name={next.icon} />
            </span>
            <span style={{ flex: 1 }}>
              <small className="muted">Next feature</small>
              <h3 style={{ margin: 0 }}>{next.name}</h3>
            </span>
            <Icon name="arrow" />
          </Link>
        </div>
      </section>
    </>
  );
}
