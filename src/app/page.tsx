import Link from "next/link";
import { FeatureTabs } from "@/components/FeatureTabs";
import { HeroVisual } from "@/components/HeroVisual";
import { Icon } from "@/components/Icon";
import { features } from "@/lib/features";
import { site } from "@/lib/site";
import { useCases } from "@/lib/use-cases";

const stats = [
  { value: "0", label: "Sidecars per pod", note: "One DaemonSet per node instead" },
  { value: "9", label: "eBPF programs", note: "DNS, TCP, RTT, sched, disk, DNAT…" },
  { value: "ns", label: "Timestamp precision", note: "Measured in-kernel with bpf_ktime" },
  { value: "5 s", label: "Scaling loop", note: "Rules re-evaluated on live telemetry" },
];

const sidecar = [
  "A proxy container injected into every pod",
  "CPU and memory reserved for every replica",
  "An extra user-space hop on every request",
  "Pod restarts to inject or upgrade the proxy",
  "Only sees what passes through the proxy",
];

const kerneleye = [
  "One DaemonSet per node. Workloads are untouched",
  "No per-pod resource reservation",
  "Traffic redirected at connect(), with no proxy in the path",
  "Upgrade the agent without restarting applications",
  "Sees DNS, TCP, scheduler and disk events in the kernel",
];

const pipeline = [
  {
    title: "Instrument",
    body: "Verified eBPF programs attach to kprobes, tracepoints and cgroup hooks on every node.",
  },
  {
    title: "Collect",
    body: "Events stream through ring buffers to the Go daemon, which maps IPs and PIDs to pods and containers.",
  },
  {
    title: "Decide",
    body: "Scaling rules are checked every five seconds. Routing policies run on demand or from your alerting pipeline.",
  },
  {
    title: "Act",
    body: "Redirect traffic, resize deployments, place pods and alert your team. Every action is recorded.",
  },
];

const tech = [
  { name: "eBPF / libbpf", c: "#f59e0b" },
  { name: "Go", c: "#00add8" },
  { name: "Kubernetes", c: "#326ce5" },
  { name: "MongoDB", c: "#47a248" },
  { name: "Prometheus", c: "#e6522c" },
  { name: "Next.js console", c: "#111827" },
];

const metricLevels = [
  {
    icon: "server",
    level: "Node level",
    items: ["CPU, memory and network counters", "TCP/UDP socket counts", "Packet distribution & NAT conntrack", "Node disk-I/O latency"],
  },
  {
    icon: "boxes",
    level: "Pod level",
    items: ["DNS query latency", "TCP connect time & RTT", "Retransmits and packet loss", "Service-to-service connections"],
  },
  {
    icon: "package",
    level: "Container level",
    items: ["CPU scheduling (run-queue) latency", "Disk read/write operations", "Disk bytes and latency", "PID-namespace attribution"],
  },
] as const;

const spiParts = [
  {
    icon: "layers",
    title: "SPI",
    what: "One unified, bidirectional interface between KernelEye and every plugin. KernelEye sends metrics and settings to plugins; plugins send alerts and actions back.",
    how: "Built in. Every plugin connects through it, so the core never depends on a specific plugin.",
  },
  {
    icon: "plug",
    title: "Extensions",
    what: "Plugins that add a capability on top of the SPI, such as the built-in Notification extension for Slack, Teams, webhook and email alerts.",
    how: "Write a plugin that implements the SPI, register it, then configure it in the console. No core code changes.",
  },
] as const;

export default function Home() {
  return (
    <>
      {/* ---------------- HERO ---------------- */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">
              <span className="pill">eBPF</span> Sidecar-less orchestration for Kubernetes
            </span>
            <h1>
              See your cluster <span className="grad">from the kernel up.</span>
            </h1>
            <p className="hero-lead">
              KernelEye measures DNS, TCP, scheduling and disk latency inside the Linux kernel. It then uses that
              telemetry to route traffic, scale workloads and coordinate nodes, with no sidecars and no code
              changes.
            </p>
            <div className="hero-ctas">
              <Link href="/get-started/" className="btn btn-primary">
                Get Started <Icon name="arrow" size={18} />
              </Link>
              <Link href="/architecture/" className="btn btn-ghost">
                How it works
              </Link>
            </div>
            <div className="hero-install">
              <span className="prompt">$</span> helm install kerneleye ./charts/kerneleye -n ebpf-telemetry
            </div>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* ---------------- STATS ---------------- */}
      <section className="stats">
        <div className="container">
          <div className="stats-grid">
            {stats.map((s) => (
              <div key={s.label} className="stat">
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
                <div className="stat-note">{s.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- FEATURES ---------------- */}
      <section className="section" id="features">
        <div className="container">
          <div className="section-head center">
            <span className="kicker">Platform</span>
            <h2>One kernel data plane. Five capabilities.</h2>
            <p className="section-lead">
              Multi-node coordination, scaling, scheduling, routing and SPI extensions all work from the same
              kernel-level metrics.
            </p>
          </div>
          <FeatureTabs items={features} />
        </div>
      </section>

      {/* ---------------- USE CASES ---------------- */}
      <section className="section section-soft">
        <div className="container">
          <div className="section-head">
            <span className="kicker">Use cases</span>
            <h2>What teams use it for</h2>
            <p className="section-lead">
              Real problems, solved with the signals your kernel already produces.
            </p>
          </div>
          <div className="grid-3">
            {useCases.map((u) => (
              <Link key={u.id} href={`/use-cases/#${u.id}`} className="card usecase-card">
                <span className="card-icon">
                  <Icon name={u.icon} />
                </span>
                <div className="industry">{u.industry}</div>
                <h3>{u.title}</h3>
                <p>{u.outcomes[0]}.</p>
                <span className="card-link">
                  See how <Icon name="arrow" size={16} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- WHY SIDECAR-LESS ---------------- */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="kicker">Why sidecar-less</span>
            <h2>Stop paying the sidecar tax on every pod.</h2>
            <p className="section-lead">
              Traditional service meshes add a proxy to every replica. KernelEye puts one agent on each node and
              observes and steers traffic where it already flows: in the Linux kernel.
            </p>
          </div>
          <div className="compare">
            <div className="compare-col">
              <h3>Sidecar service mesh</h3>
              <ul>
                {sidecar.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="compare-col good">
              <h3>
                <Icon name="eye" /> KernelEye
              </h3>
              <ul>
                {kerneleye.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- HOW IT WORKS ---------------- */}
      <section className="section section-soft">
        <div className="container">
          <div className="section-head center">
            <span className="kicker">How it works</span>
            <h2>From kernel event to cluster action</h2>
            <p className="section-lead">A single closed loop, running on every node.</p>
          </div>
          <div className="pipeline">
            {pipeline.map((p) => (
              <div key={p.title} className="pipe-step">
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </div>
            ))}
          </div>
          <p style={{ textAlign: "center", marginTop: 36 }}>
            <Link href="/architecture/" className="btn btn-ghost">
              Explore the architecture <Icon name="arrow" size={16} />
            </Link>
          </p>
        </div>
      </section>

      {/* ---------------- METRICS ---------------- */}
      <section className="section">
        <div className="container">
          <div className="section-head center">
            <span className="kicker">Metrics collection</span>
            <h2>Metrics at node, pod and container level</h2>
            <p className="section-lead">
              Every kernel event is tagged with the node, pod and container it came from. Coordination, scaling, scheduling and
              routing all work from these metrics.
            </p>
          </div>
          <div className="grid-3">
            {metricLevels.map((m) => (
              <div key={m.level} className="card">
                <span className="card-icon">
                  <Icon name={m.icon} />
                </span>
                <h3>{m.level}</h3>
                <ul className="checklist">
                  {m.items.map((it) => (
                    <li key={it}>
                      <Icon name="check" size={18} />
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p style={{ textAlign: "center", marginTop: 32 }}>
            <Link href="/features/metrics/" className="btn btn-ghost">
              Explore metrics collection <Icon name="arrow" size={16} />
            </Link>
          </p>
        </div>
      </section>

      {/* ---------------- SPI ---------------- */}
      <section className="section section-soft">
        <div className="container">
          <div className="section-head">
            <span className="kicker">SPI &amp; extensions</span>
            <h2>
              Add features as <span className="grad-text">plugins, not patches.</span>
            </h2>
            <p className="section-lead">
              The SPI is the interface. Extensions are the plugins built on it. Together they let you add new
              capabilities without changing KernelEye&apos;s core code.
            </p>
          </div>
          <div className="grid-2">
            {spiParts.map((p) => (
              <div key={p.title} className="card">
                <span className="card-icon">
                  <Icon name={p.icon} />
                </span>
                <h3>{p.title}</h3>
                <h4 className="part-label">What it does</h4>
                <p>{p.what}</p>
                <h4 className="part-label">How</h4>
                <p>{p.how}</p>
              </div>
            ))}
          </div>
          <p style={{ marginTop: 32 }}>
            <Link href="/features/extensions/" className="btn btn-primary">
              Explore SPI &amp; extensions <Icon name="arrow" size={18} />
            </Link>
          </p>
        </div>
      </section>

      {/* ---------------- TECH ---------------- */}
      <section className="section">
        <div className="container">
          <div className="section-head center">
            <span className="kicker">Built on open standards</span>
            <h2>Fits the stack you already run</h2>
          </div>
          <div className="tech-strip">
            {tech.map((t) => (
              <span key={t.name} className="tech" style={{ "--c": t.c } as React.CSSProperties}>
                <i /> {t.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="section">
        <div className="container">
          <div className="cta">
            <div>
              <h2>Put kernel telemetry to work on your cluster.</h2>
              <p>
                Install with one Helm chart in 10 to 15 minutes. Then add alerts, scaling rules and routing
                policies at your own pace.
              </p>
            </div>
            <div className="cta-actions">
              <Link href="/get-started/" className="btn btn-primary">
                <Icon name="rocket" size={18} /> Installation guide
              </Link>
              <a href={site.repo} className="btn btn-ghost" target="_blank" rel="noreferrer">
                <Icon name="github" size={18} /> Star on GitHub
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
