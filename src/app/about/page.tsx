import { Backdrop } from "@/components/Backdrop";
import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { CopyCitation } from "@/components/CopyCitation";
import { Icon } from "@/components/Icon";
import { paper, paperBibtex, site } from "@/lib/site";
import dharshana from "@/assets/team/dharshana.jpg";
import irushi from "@/assets/team/irushi.jpg";
import ishini from "@/assets/team/ishini.jpg";
import kavishka from "@/assets/team/kavishka.jpg";
import panchali from "@/assets/team/panchali.jpg";
import susith from "@/assets/team/susith.jpg";
import vishan from "@/assets/team/vishan.jpg";

export const metadata: Metadata = {
  title: "About",
  description: "The idea behind KernelEye and the team that built it.",
};

interface Links {
  github?: string;
  linkedin?: string;
}

interface Member {
  name: string;
  /** The part of KernelEye this person built. */
  area: string;
  summary: string;
  photo: StaticImageData;
  links: Links;
}

interface Supervisor {
  name: string;
  role: string;
  photo: StaticImageData;
}

/** In component order (1-4), which is also the author order of the paper. */
const members: Member[] = [
  {
    name: "Irushi Gunawardana",
    area: "eBPF telemetry & SPI",
    summary: "Kernel probes, the per-node agent and the extension interface.",
    photo: irushi,
    links: { github: "https://github.com/IrushiGunawardana", linkedin: "https://www.linkedin.com/in/irushigunawardana/" },
  },
  {
    name: "Panchali Samarasinghe",
    area: "Adaptive traffic routing",
    summary: "Moves traffic away from slow backends, inside the kernel.",
    photo: panchali,
    links: { github: "https://github.com/panchaliSam", linkedin: "https://www.linkedin.com/in/panchali-samarasinghe-597a9a2a1/" },
  },
  {
    name: "Ishini Aponso",
    area: "Scaling & scheduling",
    summary: "Latency-aware autoscaling and the metrics-aware scheduler.",
    photo: ishini,
    links: { github: "https://github.com/IshiniA", linkedin: "https://www.linkedin.com/in/ishini-aponso/" },
  },
  {
    name: "Kavishka Chandrasekara",
    area: "Multi-node coordination",
    summary: "Shares kernel signals between nodes across the cluster.",
    photo: kavishka,
    links: { github: "https://github.com/KavishkaSashmitha", linkedin: "https://www.linkedin.com/in/kavishka-sashmitha/" },
  },
];

/** Highlighted in the paper's author list. */
const teamNames = new Set(members.map((m) => m.name));

const supervisors: Supervisor[] = [
  { name: "Dr. Dharshana Kasthurirathna", role: "Supervisor", photo: dharshana },
  { name: "Mr. Vishan Jayasinghearachchi", role: "Co-supervisor", photo: vishan },
  { name: "Mr. Susith Rupasinghe", role: "External co-supervisor", photo: susith },
];

const facts = [
  { value: paper.venue, label: `Peer-reviewed, ${paper.publisher}` },
  { value: "SLIIT", label: "Undergraduate research" },
  { value: "4 components", label: "One agent per node" },
  { value: site.license, label: "Open source licence" },
];

const references = [
  { text: "Dissecting Overheads of Service Mesh Sidecars", source: "Lentz et al., SoCC 2023" },
  { text: "Introduction to eBPF", source: "Linux Foundation, 2021" },
  { text: "BPF Performance Tools", source: "B. Gregg, Addison-Wesley, 2019" },
  { text: "DaemonSet", source: "Kubernetes documentation" },
];

function SocialLinks({ name, links }: { name: string; links: Links }) {
  return (
    <div className="member-links">
      {links.github && (
        <a href={links.github} target="_blank" rel="noreferrer" aria-label={`${name} on GitHub`} className="icon-btn">
          <Icon name="github" size={17} />
        </a>
      )}
      {links.linkedin && (
        <a href={links.linkedin} target="_blank" rel="noreferrer" aria-label={`${name} on LinkedIn`} className="icon-btn">
          <Icon name="linkedin" size={17} />
        </a>
      )}
    </div>
  );
}

export default function About() {
  return (
    <div className="about-page">
      <section className="page-hero">
        <Backdrop variant="page" />
        <div className="container">
          <div className="breadcrumb">
            <Link href="/">Home</Link> / About
          </div>
          <h1>About KernelEye</h1>
          <p>
            KernelEye began as undergraduate research into one question: can Kubernetes orchestration be driven by what
            the kernel observes, without a sidecar in every pod? The answer is published at{" "}
            <a href="#paper">{paper.venue}</a>.
          </p>
          <dl className="about-facts">
            {facts.map((f) => (
              <div key={f.label}>
                <dt>{f.value}</dt>
                <dd>{f.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="container split about-research">
          <div>
            <span className="kicker">The research</span>
            <h2>Kubernetes orchestration driven by kernel telemetry</h2>
            <p className="section-lead">
              Sidecar service meshes add a proxy to every pod. That proxy costs CPU and memory, adds a hop to every
              request, and takes part in every rollout.
            </p>
            <p className="section-lead">
              KernelEye replaces it with eBPF metrics collection and a single agent per node. The same metrics then
              drive adaptive routing, scaling and scheduling, and multi-node coordination. New capabilities plug in as
              extensions through the unified SPI.
            </p>
            <div className="about-reading">
              <h3>Background reading</h3>
              <ol>
                {references.map((r) => (
                  <li key={r.text}>
                    <span>{r.text}</span>
                    <small>{r.source}</small>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <article className="pub" id="paper" aria-labelledby="paper-title">
            <header className="pub-head">
              <span className="pub-venue">
                <span className="pub-publisher">{paper.publisher}</span>
                {paper.venue} · {paper.location}
              </span>
              <span className="pub-open">Open access</span>
            </header>

            <span className="pub-kind">Peer-reviewed paper</span>
            <h3 className="pub-title" id="paper-title">
              {paper.title}
            </h3>
            <p className="pub-authors">
              {paper.authors.map((a, i) => (
                <span key={a} className={teamNames.has(a) ? "is-team" : undefined}>
                  {a}
                  {i < paper.authors.length - 1 ? ", " : ""}
                </span>
              ))}
            </p>

            <dl className="pub-facts">
              <div className="wide">
                <dt>Published in</dt>
                <dd>{paper.proceedings}</dd>
              </div>
              <div>
                <dt>Pages</dt>
                <dd>{paper.pages}</dd>
              </div>
              <div>
                <dt>Licence</dt>
                <dd>{paper.licence}</dd>
              </div>
              <div className="wide">
                <dt>DOI</dt>
                <dd>
                  <a href={`https://doi.org/${paper.doi}`} className="pub-doi">
                    {paper.doi}
                  </a>
                </dd>
              </div>
            </dl>

            <div className="pub-actions">
              <a href={paper.url} className="btn btn-primary" target="_blank" rel="noreferrer">
                <Icon name="book" size={17} /> Read the paper
              </a>
              <CopyCitation text={paperBibtex} />
            </div>
          </article>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container">
          <div className="section-head center">
            <span className="kicker">The team</span>
            <h2>The people behind KernelEye</h2>
            <p className="section-lead">Four engineers, one component each, and one shared agent on every node.</p>
          </div>
          <ul className="member-grid">
            {members.map((m, i) => (
              <li key={m.name} className="member-card">
                <Image src={m.photo} alt="" className="member-photo" width={88} height={88} placeholder="blur" />
                <span className="member-area">
                  <span className="member-index">0{i + 1}</span>
                  {m.area}
                </span>
                <h3>{m.name}</h3>
                <p>{m.summary}</p>
                <SocialLinks name={m.name} links={m.links} />
              </li>
            ))}
          </ul>

          <div className="advisor-block">
            <h3 className="advisor-heading">Supervised by</h3>
            <ul className="advisor-grid">
              {supervisors.map((s) => (
                <li key={s.name} className="advisor-card">
                  <Image src={s.photo} alt="" className="advisor-photo" width={56} height={56} placeholder="blur" />
                  <div>
                    <strong>{s.name}</strong>
                    <span>{s.role}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta">
            <div>
              <h2>Open source, {site.license} licensed.</h2>
              <p>Read the code, open an issue, or build an extension on the SPI.</p>
            </div>
            <div className="cta-actions">
              <a href={site.repo} className="btn btn-primary" target="_blank" rel="noreferrer">
                <Icon name="github" size={18} /> View on GitHub
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
