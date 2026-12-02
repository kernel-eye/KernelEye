/**
 * Decorative background: a honeycomb of pointy-top hexagons (the logo's pupil shape),
 * faded out with a radial mask, with packets running along cell edges. Purely decorative: aria-hidden, no pointer events.
 *
 * Coordinates are in CSS pixels relative to the horizontal centre of the section, so the
 * cells stay aligned to the grid at every viewport width. Colours come from theme tokens
 * (.bd-* in globals.css).
 */

const R = 30; // hex circumradius
const HW = R * Math.sqrt(3); // hex width
const r2 = (n: number) => Math.round(n * 100) / 100;

type Variant = "hero" | "page" | "cta" | "docs";

/** Centre of cell (col, row) in an odd-row-offset honeycomb whose origin matches the pattern tile. */
function cell(col: number, row: number) {
  const odd = ((row % 2) + 2) % 2 === 1;
  return { x: r2(col * HW + (odd ? 0 : HW / 2)), y: r2(R + row * 1.5 * R) };
}

function hexD(x: number, y: number, r = R) {
  const w = r2((r * Math.sqrt(3)) / 2);
  return `M${x} ${r2(y - r)}l${w} ${r / 2}v${r}L${x} ${r2(y + r)}l${-w} ${-r / 2}v${-r}Z`;
}

/** Path along the top edges of `n` consecutive cells in a row: the zig-zag a packet follows. */
function edgeRun(col: number, row: number, n: number) {
  const { x, y } = cell(col, row);
  let d = `M${r2(x - HW / 2)} ${r2(y - R / 2)}`;
  for (let i = 0; i < n; i++) {
    const cx = x + i * HW;
    d += `L${r2(cx)} ${r2(y - R)}L${r2(cx + HW / 2)} ${r2(y - R / 2)}`;
  }
  return d;
}

const layouts: Record<
  Variant,
  {
    mask: string;
    runs: { c: number; r: number; n: number; dur: number; delay: number }[];
  }
> = {
  hero: {
    mask: "ellipse 55% 85% at 78% 45%",
    runs: [
      { c: 2, r: 3, n: 6, dur: 7, delay: 0 },
      { c: -8, r: 2, n: 5, dur: 9, delay: 2.5 },
      { c: 6, r: 9, n: 5, dur: 8, delay: 4 },
    ],
  },
  page: {
    mask: "ellipse 55% 90% at 85% 0%",
    runs: [{ c: 5, r: 2, n: 7, dur: 8, delay: 0 }],
  },
  cta: {
    mask: "ellipse 50% 100% at 100% 0%",
    runs: [{ c: 6, r: 1, n: 5, dur: 7, delay: 1 }],
  },
  docs: {
    mask: "ellipse 70% 100% at 80% 0%",
    runs: [{ c: 7, r: 1, n: 6, dur: 9, delay: 0 }],
  },
};

export function Backdrop({ variant = "page" }: { variant?: Variant }) {
  const L = layouts[variant];
  const id = `bd-${variant}`;
  const style = {
    maskImage: `radial-gradient(${L.mask}, #000 0%, transparent 100%)`,
    WebkitMaskImage: `radial-gradient(${L.mask}, #000 0%, transparent 100%)`,
  } as React.CSSProperties;

  return (
    <div className={`backdrop backdrop-${variant}`} aria-hidden="true" style={style}>
      <svg width="100%" height="100%">
        <defs>
          <pattern id={id} width={r2(HW)} height={3 * R} patternUnits="userSpaceOnUse">
            <path
              className="bd-grid"
              d={`${hexD(r2(HW / 2), R)}M${r2(HW / 2)} ${2 * R}V${3 * R}`}
              fill="none"
            />
          </pattern>
        </defs>
        <svg x="50%" y="0" overflow="visible">
          <rect x={-3000} y={0} width={6000} height={2000} fill={`url(#${id})`} />
          {L.runs.map((run) => {
            const d = edgeRun(run.c, run.r, run.n);
            return (
              <g key={`${run.c},${run.r}`}>
                <path className="bd-run" d={d} />
                <circle className="bd-packet" r="2.4">
                  <animateMotion dur={`${run.dur}s`} begin={`${run.delay}s`} repeatCount="indefinite" path={d} />
                </circle>
              </g>
            );
          })}
        </svg>
      </svg>
    </div>
  );
}
