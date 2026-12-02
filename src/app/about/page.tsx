import { Backdrop } from "@/components/Backdrop";
import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { site } from "@/lib/site";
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

interface Person {
  name: string;
  /** Title, shown for supervisors only. */
  role?: string;
  photo: StaticImageData;
  links?: { github?: string; linkedin?: string };
}

const contributors: Person[] = [
  {
    name: "Gunawardana D. D. I.",
    photo: irushi,
    links: { github: "https://github.com/IrushiGunawardana", linkedin: "https://www.linkedin.com/in/irushigunawardana/" },
  },
  {
    name: "Aponso G. I. A.",
    photo: ishini,
    links: { github: "https://github.com/IshiniA", linkedin: "https://www.linkedin.com/in/ishini-aponso/" },
  },
  {
    name: "Samarasinghe P. P.",
    photo: panchali,
    links: { github: "https://github.com/panchaliSam", linkedin: "https://www.linkedin.com/in/panchali-samarasinghe-597a9a2a1/" },
  },
  {
    name: "Sashmitha G. C. K.",
    photo: kavishka,
    links: { github: "https://github.com/KavishkaSashmitha", linkedin: "https://www.linkedin.com/in/kavishka-sashmitha/" },
  },
];

const supervisors: Person[] = [
  { name: "Dr. Dharshana Kasthurirathna", role: "Supervisor", photo: dharshana },
  { name: "Mr. Vishan Jayasinghearachchi", role: "Co-Supervisor", photo: vishan },
  { name: "Mr. Susith Rupasinghe", role: "External Co-Supervisor", photo: susith },
];

function PersonCard({ p }: { p: Person }) {
  return (
    <div className="card person-card">
      <Image src={p.photo} alt={p.name} className="person-photo" width={96} height={96} placeholder="blur" />
      <h3>{p.name}</h3>
      {p.role && <span className="person-role">{p.role}</span>}
      {p.links && (
        <div className="person-links">
          {p.links.github && (
            <a href={p.links.github} target="_blank" rel="noreferrer" aria-label={`${p.name} on GitHub`} className="icon-btn">
              <Icon name="github" size={17} />
            </a>
          )}
          {p.links.linkedin && (
            <a href={p.links.linkedin} target="_blank" rel="noreferrer" aria-label={`${p.name} on LinkedIn`} className="icon-btn">
              <Icon name="linkedin" size={17} />
            </a>
          )}
        </div>
      )}
    </div>
  );
}

const references = [
  "Lentz et al., “Dissecting Overheads of Service Mesh Sidecars,” SoCC 2023",
  "Linux Foundation, “Introduction to eBPF,” 2021",
  "B. Gregg, “BPF Performance Tools,” Addison-Wesley, 2019",
  "Kubernetes Documentation, “DaemonSet”",
];

export default function About() {
  return (
    <>
      <section className="page-hero">
        <Backdrop variant="page" />
        <div className="container">
          <div className="breadcrumb">
            <Link href="/">Home</Link> / About
          </div>
          <h1>About KernelEye</h1>
          <p>
            KernelEye began as undergraduate research into a question: can Kubernetes orchestration be driven by what
            the kernel observes, without a sidecar in every pod?
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container split" style={{ alignItems: "start" }}>
          <div>
            <span className="kicker">The research</span>
            <h2>Architectural optimisation of Kubernetes with runtime-aware eBPF telemetry</h2>
            <p className="section-lead">
              Sidecar service meshes add a proxy to every pod. That proxy costs CPU and memory, adds a hop to every
              request, and takes part in every rollout. KernelEye replaces it with kernel-level metrics collection and a
              single agent per node. The same metrics then drive multi-node coordination, scaling and scheduling,
              and adaptive routing, and new capabilities plug in as extensions through the unified SPI.
            </p>
            <div className="callout">
              Sri Lanka Institute of Information Technology (SLIIT)
            </div>
          </div>
          <div className="card">
            <h3>References</h3>
            <ol style={{ paddingLeft: 20, margin: 0, color: "var(--text-2)" }}>
              {references.map((r) => (
                <li key={r} style={{ padding: "6px 0" }}>
                  {r}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container">
          <div className="section-head center">
            <span className="kicker">Contributors</span>
            <h2>The people behind KernelEye</h2>
            <p className="section-lead">
              A compact team focused on kernel metrics, orchestration logic and multi-node coordination.
            </p>
          </div>
          <div className="people-grid">
            {contributors.map((p) => (
              <PersonCard key={p.name} p={p} />
            ))}
          </div>

          <div className="section-head center" style={{ marginTop: 72 }}>
            <span className="kicker">Supervision</span>
            <h2>Supervisors</h2>
          </div>
          <div className="people-grid people-grid-3">
            {supervisors.map((p) => (
              <PersonCard key={p.name} p={p} />
            ))}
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
    </>
  );
}
