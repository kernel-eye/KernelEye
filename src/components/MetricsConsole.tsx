"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";

/**
 * Home-page metrics section: pick a level (node, pod, container) and a console panel shows
 * those metrics with live sparklines. Values are illustrative (labelled as sample data):
 * a bounded random walk per metric. Styled with the console tokens from the design spec.
 * Cycles levels on its own until the visitor picks one; pauses off-screen and for reduced motion.
 */

interface Metric {
  key: string;
  unit: string;
  base: number;
  spread: number;
  digits: number;
  warn?: number;
}

interface Level {
  id: string;
  icon: IconName;
  name: string;
  scope: string;
  blurb: string;
  metrics: Metric[];
}

const LEVELS: Level[] = [
  {
    id: "node",
    icon: "server",
    name: "Node",
    scope: "node · worker-2",
    blurb: "Sockets, connection tracking and disk latency for the whole machine.",
    metrics: [
      { key: "tcp_sockets", unit: "", base: 412, spread: 40, digits: 0 },
      { key: "udp_sockets", unit: "", base: 38, spread: 8, digits: 0 },
      { key: "nat_conntrack", unit: "", base: 1840, spread: 160, digits: 0 },
      { key: "disk_latency", unit: "ms", base: 2.4, spread: 1.6, digits: 1, warn: 4.5 },
    ],
  },
  {
    id: "pod",
    icon: "boxes",
    name: "Pod",
    scope: "pod · checkout-7f9c",
    blurb: "What each pod's users feel: DNS, connect time, round trips and loss.",
    metrics: [
      { key: "dns_latency", unit: "ms", base: 3.1, spread: 2.2, digits: 1, warn: 6 },
      { key: "tcp_connect", unit: "ms", base: 1.2, spread: 0.6, digits: 2 },
      { key: "rtt", unit: "ms", base: 0.84, spread: 0.4, digits: 2 },
      { key: "tcp_retrans", unit: "/s", base: 0.6, spread: 0.9, digits: 1, warn: 1.8 },
    ],
  },
  {
    id: "container",
    icon: "package",
    name: "Container",
    scope: "container · payments-api",
    blurb: "Scheduler delay and disk I/O per container, to find the noisy neighbour.",
    metrics: [
      { key: "sched_latency", unit: "µs", base: 38, spread: 26, digits: 0, warn: 80 },
      { key: "disk_reads", unit: "/s", base: 120, spread: 60, digits: 0 },
      { key: "disk_write_latency", unit: "ms", base: 1.9, spread: 1.2, digits: 1 },
      { key: "disk_bytes", unit: "MB/s", base: 6.2, spread: 3, digits: 1 },
    ],
  },
];

const POINTS = 32;

function seedSeries(m: Metric, salt: number) {
  return Array.from({ length: POINTS }, (_, i) => m.base + Math.sin(i * 0.45 + salt) * m.spread * 0.35);
}

function step(series: number[], m: Metric) {
  const last = series[series.length - 1];
  // Mean-reverting walk with an occasional spike, so a warning shows now and then.
  let next = last + (m.base - last) * 0.25 + (Math.random() - 0.5) * m.spread * 0.6;
  if (Math.random() < 0.05) next += m.spread * 1.4;
  next = Math.max(m.base - m.spread, Math.min(m.base + m.spread * 1.8, next));
  return [...series.slice(1), next];
}

function Sparkline({ data, min, max, warn }: { data: number[]; min: number; max: number; warn?: number }) {
  const W = 160;
  const H = 34;
  const y = (v: number) => H - 3 - ((v - min) / (max - min || 1)) * (H - 6);
  const d = data.map((v, i) => `${i ? "L" : "M"}${((i / (POINTS - 1)) * W).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  return (
    <svg className="mc-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {warn !== undefined && <line x1="0" x2={W} y1={y(warn)} y2={y(warn)} className="mc-warn-line" />}
      <path d={d} />
    </svg>
  );
}

export function MetricsConsole() {
  const [active, setActive] = useState(1);
  const [series, setSeries] = useState(() => LEVELS.map((l) => l.metrics.map((m, i) => seedSeries(m, i * 1.7))));
  const pinned = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    let tick = 0;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (root.current) io.observe(root.current);
    const id = window.setInterval(() => {
      if (!visible) return;
      tick++;
      setSeries((all) => all.map((lvl, li) => lvl.map((s, mi) => step(s, LEVELS[li].metrics[mi]))));
      if (!pinned.current && tick % 7 === 0) setActive((a) => (a + 1) % LEVELS.length);
    }, 900);
    return () => {
      io.disconnect();
      clearInterval(id);
    };
  }, []);

  const level = LEVELS[active];

  return (
    <div className="mc" ref={root}>
      <div className="mc-levels" role="tablist" aria-label="Metric level">
        {LEVELS.map((l, i) => (
          <button
            key={l.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            className={`mc-level${i === active ? " active" : ""}`}
            onClick={() => {
              pinned.current = true;
              setActive(i);
            }}
          >
            <Icon name={l.icon} size={22} />
            <span>
              <strong>{l.name} level</strong>
              <small>{l.blurb}</small>
            </span>
            <Icon name="arrow" size={16} className="mc-arrow" />
          </button>
        ))}
      </div>

      <div className="mc-panel" role="tabpanel" aria-label={`${level.name}-level metrics`}>
        <div className="mc-bar">
          <span className="mc-live" aria-hidden="true" />
          <span className="mc-scope">{level.scope}</span>
          <span className="mc-tag">sample data</span>
        </div>
        <div className="mc-rows">
          {level.metrics.map((m, mi) => {
            const data = series[active][mi];
            const v = data[data.length - 1];
            const hot = m.warn !== undefined && v >= m.warn;
            return (
              <div key={m.key} className={`mc-row${hot ? " hot" : ""}`}>
                <code>{m.key}</code>
                <Sparkline data={data} min={m.base - m.spread} max={m.base + m.spread * 1.8} warn={m.warn} />
                <span className="mc-value">
                  {v.toFixed(m.digits)}
                  <small>{m.unit}</small>
                </span>
              </div>
            );
          })}
        </div>
        <p className="mc-foot">
          <Icon name="clock" size={14} /> Timed in the kernel with <code>bpf_ktime_get_ns</code>, tagged with node, pod
          and container.
        </p>
      </div>
    </div>
  );
}
