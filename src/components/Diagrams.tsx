/**
 * KernelEye diagrams, drawn for the website in its own design language (not the research figures).
 *
 * Visual grammar, shared by every diagram:
 * - Boxes: surface fill, hairline border. KernelEye's own parts use the accent outline (.dg-box.ke).
 * - Kernel space sits on a tinted band below a dashed boundary, labelled in mono caps.
 * - Pods and nodes are pointy-top hexagons (the logo pupil). The brand yellow marks moving data
 *   (packets) and the one element a diagram is about.
 * - Arrows are 1.5 px with a small open chevron; packets animate along key paths and stop for
 *   reduced motion.
 * All colours come from theme tokens (.dg-* in globals.css), so every diagram works in light and dark.
 */

import type { ReactNode } from "react";

const r2 = (n: number) => Math.round(n * 100) / 100;

function hexD(x: number, y: number, r: number) {
  const w = r2((r * Math.sqrt(3)) / 2);
  return `M${x} ${r2(y - r)}l${w} ${r2(r / 2)}v${r}L${x} ${r2(y + r)}l${-w} ${r2(-r / 2)}v${-r}Z`;
}

/* ------------------------------------------------------------------ primitives */

function Frame({ id, w, h, title, children }: { id: string; w: number; h: number; title: string; children: ReactNode }) {
  return (
    <svg className="dg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title} style={{ minWidth: Math.min(w, 680) }}>
      <defs>
        <marker id={`${id}-arr`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M1 1 8.5 5 1 9" className="dg-arrowhead" />
        </marker>
        <marker id={`${id}-arr-a`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M1 1 8.5 5 1 9" className="dg-arrowhead accent" />
        </marker>
      </defs>
      {children}
    </svg>
  );
}

function Box({
  x, y, w, h, title, sub, tone = "plain", mono,
}: {
  x: number; y: number; w: number; h: number; title: string; sub?: string;
  tone?: "plain" | "ke" | "kernel" | "brand" | "muted"; mono?: boolean;
}) {
  const cy = y + h / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="8" className={`dg-box ${tone}`} />
      <text x={x + w / 2} y={sub ? cy - 4 : cy + 4.5} textAnchor="middle" className={mono ? "dg-mono" : "dg-title"}>
        {title}
      </text>
      {sub && (
        <text x={x + w / 2} y={cy + 14} textAnchor="middle" className="dg-sub">
          {sub}
        </text>
      )}
    </g>
  );
}

function Arrow({ id, d, accent, dashed, both }: { id: string; d: string; accent?: boolean; dashed?: boolean; both?: boolean }) {
  const m = `url(#${id}-arr${accent ? "-a" : ""})`;
  return (
    <path
      d={d}
      className={`dg-line${accent ? " accent" : ""}${dashed ? " dashed" : ""}`}
      markerEnd={m}
      markerStart={both ? m : undefined}
    />
  );
}

function Packet({ path, dur = 3, begin = 0 }: { path: string; dur?: number; begin?: number }) {
  return (
    <circle r="3.2" className="dg-packet">
      <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={path} />
    </circle>
  );
}

function Caption({ x, y, children, anchor = "start" }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} className="dg-caption">
      {children}
    </text>
  );
}

function Label({ x, y, children, anchor = "middle", accent }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end"; accent?: boolean }) {
  return (
    <text x={x} y={y} textAnchor={anchor} className={`dg-label${accent ? " accent" : ""}`}>
      {children}
    </text>
  );
}

function Pod({ x, y, r = 14, tone }: { x: number; y: number; r?: number; tone?: "hot" | "ke" | "bad" }) {
  return <path d={hexD(x, y, r)} className={`dg-pod${tone ? ` ${tone}` : ""}`} />;
}

/* ------------------------------------------------------------------ 1. cluster architecture */

export function ArchitectureDiagram() {
  const id = "arch";
  const nodes = [40, 360, 680];
  return (
    <Frame id={id} w={960} h={560} title="KernelEye cluster architecture">
      <Caption x={40} y={22}>CLUSTER SERVICES</Caption>
      <Box x={40} y={34} w={240} h={60} title="Kubernetes API" sub="scale deployments · redirect policies" />
      <Box x={360} y={34} w={240} h={60} title="Web console" sub="metrics, rules, policies, extensions" />
      <Box x={680} y={34} w={240} h={60} title="Alert channels" sub="Slack · Teams · webhook · email" />

      {/* control bus */}
      <path d="M100 128H860" className="dg-line" />
      <Label x={176} y={122} anchor="start">REST API :8080 · Kubernetes API · SPI</Label>
      {[160, 480, 800].map((x) => (
        <g key={`up${x}`}>
          <Arrow id={id} d={`M${x} 128V98`} both />
          <circle cx={x} cy={128} r="3" className="dg-joint" />
        </g>
      ))}

      {nodes.map((x0, n) => (
        <g key={x0}>
          <Arrow id={id} d={`M${x0 + 120} 128V158`} accent />
          <rect x={x0} y={160} width={240} height={290} rx="12" className="dg-node" />
          <Caption x={x0 + 16} y={182}>{`NODE ${n + 1}`}</Caption>
          {[0, 1, 2, 3].map((k) => (
            <Pod key={k} x={x0 + 54 + k * 44} y={214} r={15} tone={n === 1 && k === 2 ? "hot" : undefined} />
          ))}
          <Label x={x0 + 120} y={250}>workload pods · no sidecar</Label>
          <Box x={x0 + 16} y={264} w={208} h={50} title="KernelEye agent" sub="DaemonSet pod" tone="ke" />
          <path d={`M${x0} 340H${x0 + 240}`} className="dg-boundary" />
          <Caption x={x0 + 224} y={358} anchor="end">KERNEL</Caption>
          <Arrow id={id} d={`M${x0 + 92} 372V318`} accent />
          <Arrow id={id} d={`M${x0 + 148} 318V372`} />
          <Label x={x0 + 86} y={333} anchor="end">events</Label>
          <Label x={x0 + 154} y={333} anchor="start">map writes</Label>
          <Box x={x0 + 16} y={376} w={208} h={34} title="eBPF programs · maps" tone="kernel" mono />
          <Label x={x0 + 120} y={432}>kprobe · tracepoint · cgroup/connect4</Label>
          <Packet path={`M${x0 + 92} 372V318`} dur={1.6} begin={n * 0.5} />
        </g>
      ))}

      {/* peer-to-peer between agents */}
      {[0, 1].map((i) => {
        const d = `M${nodes[i] + 224} 289H${nodes[i + 1] + 16}`;
        return (
          <g key={`p${i}`}>
            <Arrow id={id} d={d} accent both dashed />
            <Label x={nodes[i] + 280} y={281} accent>peer</Label>
          </g>
        );
      })}

      {/* rules store */}
      <Box x={360} y={488} w={240} h={56} title="MongoDB" sub="rules · policies · history" />
      <Arrow id={id} d="M480 450V486" both />
      <Arrow id={id} d="M160 450V516H358" both />
      <Arrow id={id} d="M800 450V516H602" both />
    </Frame>
  );
}

/* ------------------------------------------------------------------ 2. inside one node */

export function NodeViewDiagram() {
  const id = "node";
  const stages = [
    { t: "Ring-buffer reader", s: "events from every program" },
    { t: "Attribution", s: "IP / PID → pod, container" },
    { t: "Engines", s: "routing · scaling · coordination" },
    { t: "REST API · SPI", s: "console, peers, extensions" },
  ];
  return (
    <Frame id={id} w={960} h={470} title="Inside a node: kernel hooks feed the KernelEye agent">
      <Caption x={24} y={26}>USER SPACE</Caption>
      <rect x={24} y={40} width={250} height={190} rx="10" className="dg-box muted" />
      <Label x={149} y={62}>workload pods (unchanged)</Label>
      {[
        { x: 84, y: 112, n: "frontend" },
        { x: 149, y: 112, n: "checkout" },
        { x: 214, y: 112, n: "payments" },
        { x: 116, y: 176, n: "cart" },
        { x: 182, y: 176, n: "search" },
      ].map((p) => (
        <g key={p.n}>
          <Pod x={p.x} y={p.y} r={20} />
          <text x={p.x} y={p.y + 36} textAnchor="middle" className="dg-sub">{p.n}</text>
        </g>
      ))}

      <rect x={300} y={40} width={636} height={190} rx="10" className="dg-box ke" />
      <text x={320} y={66} className="dg-title">KernelEye agent</text>
      <Label x={916} y={66} anchor="end">one DaemonSet pod per node</Label>
      {stages.map((s, i) => {
        const x = 320 + i * 152;
        return (
          <g key={s.t}>
            <Box x={x} y={96} w={136} h={92} title={s.t} sub={s.s} tone={i === 2 ? "brand" : "plain"} />
            {i < 3 && <Arrow id={id} d={`M${x + 136} 142H${x + 150}`} accent />}
          </g>
        );
      })}

      <path d="M12 254H948" className="dg-boundary" />
      <rect x={12} y={262} width={936} height={196} rx="10" className="dg-kernel-band" />
      <Caption x={24} y={284}>KERNEL SPACE</Caption>

      <Box x={300} y={296} w={636} h={36} title="eBPF maps · ring buffers" tone="kernel" mono />
      {[
        { t: "kprobe / kretprobe", x: 300 },
        { t: "tracepoint", x: 462 },
        { t: "fentry", x: 624 },
        { t: "cgroup/connect4", x: 786 },
      ].map((h) => (
        <g key={h.t}>
          <Box x={h.x} y={356} w={150} h={34} title={h.t} tone="plain" mono />
          <Arrow id={id} d={`M${h.x + 75} 356V334`} accent={h.t !== "cgroup/connect4"} />
        </g>
      ))}
      <Box x={24} y={412} w={912} h={34} title="TCP/IP stack · DNS · CPU scheduler · block I/O" tone="muted" />

      {/* events up, actions down */}
      <Arrow id={id} d="M388 296V190" accent />
      <Label x={394} y={246} anchor="start" accent>events</Label>
      <Packet path="M388 296V190" dur={1.4} />
      <Arrow id={id} d="M700 190V296" />
      <Label x={706} y={246} anchor="start">redirect map writes</Label>

      {/* pods reach the kernel through ordinary syscalls */}
      <path d="M149 230V412" className="dg-line dashed" />
      <Label x={157} y={330} anchor="start">syscalls</Label>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 3. closed loop */

export function DataPipelineDiagram() {
  const id = "pipe";
  const steps = [
    { n: "01", t: "Instrument", s: ["Verified eBPF programs", "attach to kernel hooks"] },
    { n: "02", t: "Collect", s: ["Ring buffers → agent,", "tagged with pod + container"] },
    { n: "03", t: "Decide", s: ["Rules every 5 s; policies", "on demand or on alert"] },
    { n: "04", t: "Act", s: ["Redirect, scale, place,", "alert, tell the peers"] },
  ];
  const flow = "M220 95H750";
  return (
    <Frame id={id} w={960} h={250} title="Closed loop: instrument, collect, decide, act">
      {steps.map((s, i) => {
        const x = 30 + i * 240;
        return (
          <g key={s.t}>
            <rect x={x} y={30} width={190} height={130} rx="10" className={`dg-box ${i === 3 ? "ke" : "plain"} dg-cycle`} style={{ animationDelay: `${i}s` }} />
            <text x={x + 18} y={56} className="dg-step">{s.n}</text>
            <text x={x + 18} y={86} className="dg-title big">{s.t}</text>
            <text x={x + 18} y={114} className="dg-sub left">{s.s[0]}</text>
            <text x={x + 18} y={132} className="dg-sub left">{s.s[1]}</text>
            {i < 3 && <Arrow id={id} d={`M${x + 192} 95H${x + 238}`} accent />}
          </g>
        );
      })}
      <Packet path={flow} dur={4} />
      <Arrow id={id} d="M845 162V210H125V164" dashed />
      <Label x={480} y={230}>actions change what the kernel sees next, and the loop measures the effect</Label>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 4. adaptive routing */

export function RoutingDiagram() {
  const id = "route";
  const backends = [
    { y: 70, n: "checkout-a", m: "DNS 41 ms", tone: "bad" as const },
    { y: 170, n: "checkout-b", m: "DNS 3 ms", tone: "hot" as const },
    { y: 270, n: "checkout-c", m: "DNS 12 ms", tone: undefined },
  ];
  const best = "M386 200C470 200 520 170 640 170";
  return (
    <Frame id={id} w={960} h={360} title="Adaptive routing: new connections go to the healthiest backend">
      <Pod x={80} y={200} r={30} />
      <Label x={80} y={252}>client pod</Label>
      <Arrow id={id} d="M114 200H206" />
      <Label x={160} y={190}>connect()</Label>

      <rect x={210} y={160} width={176} height={80} rx="10" className="dg-box kernel" />
      <text x={298} y={192} textAnchor="middle" className="dg-mono">Cilium socket LB</text>
      <text x={298} y={214} textAnchor="middle" className="dg-sub">eBPF · rewrites the destination</text>
      <Caption x={210} y={268}>IN THE KERNEL · NO PROXY</Caption>

      <Box x={210} y={30} w={176} h={64} title="KernelEye agent" sub="ranks candidates" tone="ke" />
      <Arrow id={id} d="M298 96V158" accent />
      <Label x={304} y={132} anchor="start" accent>local redirect policy</Label>

      {backends.map((b) => {
        const d = `M386 200C470 200 520 ${b.y} 640 ${b.y}`;
        const hot = b.tone === "hot";
        return (
          <g key={b.n}>
            {hot ? <Arrow id={id} d={d} accent /> : <path d={d} className="dg-line dashed faint" />}
            <Pod x={672} y={b.y} r={26} tone={b.tone} />
            <text x={712} y={b.y - 2} className="dg-title">{b.n}</text>
            <text x={712} y={b.y + 16} className={`dg-mono small${hot ? " good" : b.tone === "bad" ? " bad" : ""}`}>{b.m}</text>
          </g>
        );
      })}
      <Packet path={best} dur={1.8} />
      <Packet path={best} dur={1.8} begin={0.9} />

      <Label x={480} y={340}>Without Cilium, KernelEye switches the Service selector instead. Redirects are shared with every node and expire on their own.</Label>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 5. scaling loop */

export function ScalingLoopDiagram() {
  const id = "scale";
  const C = { x: 250, y: 190 };
  const R = 128;
  const steps = [
    { a: -90, t: "Read live metrics", s: "dns_latency · rtt · tcp_retrans" },
    { a: 0, t: "Check each rule", s: "metric vs threshold" },
    { a: 90, t: "Compute replicas", s: "± step, within min/max" },
    { a: 180, t: "Patch Deployment", s: "Kubernetes API" },
  ];
  const at = (deg: number) => ({ x: C.x + R * Math.cos((deg * Math.PI) / 180), y: C.y + R * Math.sin((deg * Math.PI) / 180) });
  const arc = (a0: number, a1: number) => {
    const p0 = at(a0 + 24);
    const p1 = at(a1 - 24);
    return `M${r2(p0.x)} ${r2(p0.y)}A${R} ${R} 0 0 1 ${r2(p1.x)} ${r2(p1.y)}`;
  };
  const bars = [2, 2, 3, 4, 5, 5, 4];
  return (
    <Frame id={id} w={960} h={380} title="Scaling loop: rules are checked against live metrics every five seconds">
      <circle cx={C.x} cy={C.y} r={R} className="dg-orbit" />
      {steps.map((s, i) => (
        <Arrow key={`a${i}`} id={id} d={arc(s.a, steps[(i + 1) % 4].a + (i === 3 ? 360 : 0))} accent />
      ))}
      <Packet path={`M${C.x} ${C.y - R}A${R} ${R} 0 1 1 ${C.x - 0.01} ${C.y - R}`} dur={5} />
      <text x={C.x} y={C.y - 4} textAnchor="middle" className="dg-big">5 s</text>
      <text x={C.x} y={C.y + 18} textAnchor="middle" className="dg-sub">control loop</text>
      {steps.map((s) => {
        const p = at(s.a);
        const w = 168;
        return <Box key={s.t} x={r2(p.x - w / 2)} y={r2(p.y - 26)} w={w} h={52} title={s.t} sub={s.s} tone={s.a === 180 ? "ke" : "plain"} />;
      })}

      {/* replicas over time */}
      <Caption x={540} y={60}>REPLICAS · checkout</Caption>
      <path d="M540 300H920" className="dg-line" />
      <path d="M540 150H920" className="dg-line dashed faint" />
      <Label x={544} y={144} anchor="start">max 5</Label>
      {bars.map((v, i) => (
        <rect key={i} x={556 + i * 52} y={300 - v * 30} width={34} height={v * 30} className={`dg-bar${i >= 2 && i <= 4 ? " up" : ""}`} />
      ))}
      <path d="M556 236C610 236 640 176 700 150S800 168 840 214 900 250 920 252" className="dg-line brand" />
      <Label x={706} y={140} anchor="start">DNS latency</Label>
      <Label x={540} y={326} anchor="start">DNS latency crosses the threshold → +1 per tick until it recovers</Label>
      <Label x={540} y={346} anchor="start">The scheduler places each new pod on the best-scoring node.</Label>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 6. coordination */

export function CoordinationDiagram() {
  const id = "coord";
  const C = { x: 300, y: 195 };
  const nodes = Array.from({ length: 6 }, (_, i) => {
    const a = (-90 + i * 60) * (Math.PI / 180);
    return { x: r2(C.x + 150 * Math.cos(a)), y: r2(C.y + 140 * Math.sin(a)), n: `node-${i + 1}` };
  });
  const src = nodes[0];
  return (
    <Frame id={id} w={960} h={400} title="Multi-node coordination: agents exchange messages peer to peer">
      {nodes.slice(1).map((n, i) => {
        const d = `M${src.x} ${src.y}L${n.x} ${n.y}`;
        const uni = i === 2;
        return (
          <g key={n.n}>
            <path d={d} className={`dg-line ${uni ? "brand" : "accent"}`} />
            <Packet path={d} dur={uni ? 1.6 : 2.2} begin={i * 0.25} />
          </g>
        );
      })}
      {[nodes[1], nodes[2]].map((n) => (
        <path key={`m${n.n}`} d={`M${nodes[4].x} ${nodes[4].y}L${n.x} ${n.y}`} className="dg-line plain" />
      ))}
      {nodes.map((n, i) => (
        <g key={n.n}>
          <Pod x={n.x} y={n.y} r={30} tone={i === 0 ? "ke" : i === 3 ? "hot" : undefined} />
          <text x={n.x + (n.x > C.x ? 40 : n.x < C.x ? -40 : 0)} y={n.y + (n.x === C.x ? (n.y < C.y ? -40 : 50) : 5)} textAnchor={n.x > C.x ? "start" : n.x < C.x ? "end" : "middle"} className="dg-mono">
            {n.n}
          </text>
        </g>
      ))}

      <Caption x={600} y={70}>DELIVERY MODES</Caption>
      {[
        { y: 98, t: "Broadcast", s: "metric summaries and routing redirects to every node", c: "accent" },
        { y: 168, t: "Unicast", s: "one node, e.g. a scheduling hint to the target", c: "brand" },
        { y: 238, t: "Multicast", s: "a chosen group of nodes", c: "plain" },
      ].map((m) => (
        <g key={m.t}>
          <path d={`M600 ${m.y + 10}H640`} className={`dg-line ${m.c}`} />
          <text x={656} y={m.y + 6} className="dg-title">{m.t}</text>
          <text x={656} y={m.y + 26} className="dg-sub left">{m.s}</text>
        </g>
      ))}
      <Label x={600} y={318} anchor="start">Discovery, handshake and peer health are automatic.</Label>
      <Label x={600} y={338} anchor="start">Every message is logged with per-peer statistics.</Label>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 7. SPI */

export function SpiDiagram() {
  const id = "spi";
  const plugins = [
    { t: "Notifications", s: "Slack · Teams · webhook · email", tone: "brand" as const },
    { t: "Your extension", s: "any tool or workflow" },
    { t: "Collectors", s: "extra metric sources" },
    { t: "Integrations", s: "ticketing, chat-ops, CI" },
  ];
  return (
    <Frame id={id} w={960} h={380} title="The SPI: one bidirectional interface between KernelEye and every plugin">
      <Box x={300} y={24} w={360} h={70} title="KernelEye core" sub="metrics · settings · actions" tone="ke" />
      <Arrow id={id} d="M440 96V150" accent />
      <Arrow id={id} d="M520 150V96" />
      <Label x={432} y={128} anchor="end" accent>metrics, settings</Label>
      <Label x={528} y={128} anchor="start">alerts, actions</Label>

      <rect x={40} y={152} width={880} height={56} rx="10" className="dg-box kernel" />
      <text x={480} y={178} textAnchor="middle" className="dg-title">SPI · Service Provider Interface</text>
      <text x={480} y={197} textAnchor="middle" className="dg-mono small">Name() string · Run(ctx, params) error</text>

      {plugins.map((p, i) => {
        const x = 40 + i * 226;
        return (
          <g key={p.t}>
            <Arrow id={id} d={`M${x + 90} 210V262`} accent />
            <Arrow id={id} d={`M${x + 120} 262V210`} />
            <Box x={x} y={264} w={202} h={66} title={p.t} sub={p.s} tone={p.tone ?? "plain"} />
          </g>
        );
      })}
      <Packet path="M440 96V150" dur={1.4} />
      <Label x={480} y={364}>Plugins are registered, not patched in. The console builds each plugin&apos;s settings form from its description.</Label>
    </Frame>
  );
}

/* ------------------------------------------------------------------ registry */

export const diagrams = {
  architecture: { C: ArchitectureDiagram, caption: "Each node runs one KernelEye agent next to unchanged workloads. Agents talk to each other peer to peer." },
  "node-view": { C: NodeViewDiagram, caption: "Kernel events flow up through maps into the agent; routing decisions flow back down into the kernel." },
  "data-pipeline": { C: DataPipelineDiagram, caption: "A single closed loop runs on every node." },
  routing: { C: RoutingDiagram, caption: "Backends are ranked on live kernel metrics; the chosen pod is applied as a Cilium local redirect policy." },
  "scaling-loop": { C: ScalingLoopDiagram, caption: "Every enabled rule is checked every five seconds." },
  coordination: { C: CoordinationDiagram, caption: "A decision made on one node is known across the cluster." },
  spi: { C: SpiDiagram, caption: "Data flows both ways through one interface, so the core never depends on a specific plugin." },
} as const;

export type DiagramName = keyof typeof diagrams;

export function Diagram({ name, caption }: { name: DiagramName; caption?: string | false }) {
  const d = diagrams[name];
  if (!d) return null;
  const C = d.C;
  return (
    <figure className="diagram dg-figure">
      <div className="dg-scroll">
        <C />
      </div>
      {caption !== false && <figcaption>{caption ?? d.caption}</figcaption>}
    </figure>
  );
}
