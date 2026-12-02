/**
 * KernelEye icon set, drawn for this site rather than taken from a stock library.
 *
 * Grammar, so new icons stay consistent:
 * - 24 × 24 grid, 1.5 stroke, square caps and mitred joins (crisp, technical; no rounded "app" look).
 * - The pointy-top hexagon from the logo stands for a pod, node or cluster member.
 * - A filled shape marks the one element that matters (the pupil, the redirected lane, the active node).
 * GitHub and LinkedIn use their official marks.
 */

type Glyph = React.ReactNode;

/** Pointy-top hexagon path centred on (cx, cy) with circumradius r. */
function hex(cx: number, cy: number, r: number) {
  const w = +(r * 0.866).toFixed(2);
  const h = +(r / 2).toFixed(2);
  return `M${cx} ${cy - r}l${w} ${h}v${r}L${cx} ${cy + r}l${-w} ${-h}v${-r}Z`;
}

const F = { fill: "currentColor", stroke: "none" } as const;

const glyphs = {
  /* ---- brand & product ---- */
  eye: (
    <>
      <path d="M2 12c3-5 6.5-7.5 10-7.5S19 7 22 12c-3 5-6.5 7.5-10 7.5S5 17 2 12Z" />
      <path d={hex(12, 12, 3.6)} {...F} />
    </>
  ),
  route: (
    <>
      <path d="M2.5 17h19" />
      <path d="M2.5 17H8c3.5 0 4-10 8-10h5.5" />
      <path d="M18.5 4l3 3-3 3M18.5 14l3 3-3 3" />
      <path d={hex(5, 17, 2.2)} {...F} />
    </>
  ),
  scale: (
    <>
      <path d="M3 20.5h18" />
      <path d="M4.5 20.5v-5h3.5v5M10.25 20.5v-9h3.5v9" />
      <path d="M16 20.5V7h3.5v13.5" {...F} />
      <path d="M15 4.5l2.75-2 2.75 2" />
    </>
  ),
  network: (
    <>
      <path d="M12 7.5 6.6 15.4M12 7.5l5.4 7.9M8.3 18h7.4" />
      <path d={hex(12, 5, 2.8)} {...F} />
      <path d={hex(5, 18, 2.8)} />
      <path d={hex(19, 18, 2.8)} />
    </>
  ),
  plug: (
    <>
      <path d="M3.5 9h5V5.5h7V9h5v11.5h-17Z" />
      <path d="M8 15h8" />
      <path d="M10.5 2.5v3M13.5 2.5v3" />
    </>
  ),
  shield: (
    <>
      <path d="M12 2.5 20 5.5v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6Z" />
      <path d="m8.25 12 2.75 2.75 4.75-5" />
    </>
  ),
  bolt: <path d="M13.5 2 5 13.5h6.5L10 22l9-12h-6.5Z" />,
  layers: (
    <>
      <path d="M12 3 21 8l-9 5-9-5Z" />
      <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
    </>
  ),
  code: <path d="M7.5 7 2.5 12l5 5M16.5 7l5 5-5 5M14 4l-4 16" />,
  activity: <path d="M2 12h4.5l3-7.5 5 15 3-7.5H22" />,
  boxes: (
    <>
      <path d={hex(12, 7.6, 4.3)} {...F} />
      <path d={hex(8.2, 15.1, 4.3)} />
      <path d={hex(15.8, 15.1, 4.3)} />
    </>
  ),
  package: (
    <>
      <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7Z" />
      <path d="M3.5 7 12 11.5 20.5 7M12 11.5v10" />
    </>
  ),
  server: (
    <>
      <path d="M3.5 3.5h17v7h-17ZM3.5 13.5h17v7h-17Z" />
      <path d="M7 7h4M7 17h4" />
      <path d="M16 6h2v2h-2ZM16 16h2v2h-2Z" {...F} />
    </>
  ),
  cpu: (
    <>
      <path d="M6.5 6.5h11v11h-11Z" />
      <path d="M10 10h4v4h-4Z" {...F} />
      <path d="M9.5 2.5v4M14.5 2.5v4M9.5 17.5v4M14.5 17.5v4M2.5 9.5h4M2.5 14.5h4M17.5 9.5h4M17.5 14.5h4" />
    </>
  ),
  disk: (
    <>
      <path d="M2.5 13.5 5.5 5h13l3 8.5v6h-19Z" />
      <path d="M2.5 13.5h19" />
      <path d="M16.5 15.75h2v1.5h-2Z" {...F} />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5.5" rx="8" ry="3" />
      <path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </>
  ),
  terminal: (
    <>
      <path d="M2.5 4h19v16h-19Z" />
      <path d="m6.5 9 3 3-3 3M12 15.5h5.5" />
    </>
  ),
  gauge: (
    <>
      <path d="M3.5 18a8.5 8.5 0 1 1 17 0" />
      <path d="M12 18l4.5-6" />
      <path d="M2.5 18h3M18.5 18h3M12 7v2" />
    </>
  ),
  satellite: (
    <>
      <path d="M3.5 10.5a10 10 0 0 0 10 10Z" />
      <path d="m8.5 15.5 5-5" />
      <path d="M14.5 3a6.5 6.5 0 0 1 6.5 6.5M14.5 6.5a3 3 0 0 1 3 3" />
    </>
  ),
  cloud: <path d="M7 19a4.5 4.5 0 0 1-.6-9A6.2 6.2 0 0 1 18.1 9 5 5 0 0 1 17.5 19Z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M2.5 12h19M12 2.5c3.2 3.2 3.2 15.8 0 19M12 2.5c-3.2 3.2-3.2 15.8 0 19" />
    </>
  ),
  settings: (
    <>
      <path d="M3 7h9.5M18.5 7H21M3 17h2.5M11.5 17H21" />
      <path d={hex(15.5, 7, 2.6)} />
      <path d={hex(8.5, 17, 2.6)} />
    </>
  ),

  /* ---- interface ---- */
  arrow: <path d="M3.5 12h16M13.5 6l6 6-6 6" />,
  external: <path d="M7 17 17 7M8.5 7H17v8.5" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  check: <path d="m4 12.5 5 5 11-11" />,
  close: <path d="m5.5 5.5 13 13M18.5 5.5l-13 13" />,
  menu: <path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h10" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m15.5 15.5 6 6" />
    </>
  ),
  enter: <path d="M20 4.5V12a3 3 0 0 1-3 3H5.5M9.5 11l-4 4 4 4" />,
  done: (
    <>
      <path d={hex(12, 12, 10)} />
      <path d="m7.75 12.25 3 3 5.5-6" />
    </>
  ),
  planned: <path d={hex(12, 12, 10)} strokeDasharray="3 2.4" />,
  progress: (
    <>
      <path d={hex(12, 12, 10)} opacity=".3" />
      <path d="M12 2l8.66 5v10" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 6.5V12l4 2.5" />
    </>
  ),
  book: (
    <>
      <path d="M2.5 4.5H9a3 3 0 0 1 3 3v13a2.5 2.5 0 0 0-2.5-2.5h-7Z" />
      <path d="M21.5 4.5H15a3 3 0 0 0-3 3v13a2.5 2.5 0 0 1 2.5-2.5h7Z" />
    </>
  ),
  rocket: (
    <>
      <path d="M12 2c4.3 3.2 5.4 7.6 4.3 13H7.7C6.6 9.6 7.7 5.2 12 2Z" />
      <path d="M7.7 12 4.5 15.5V20l4-2.5M16.3 12l3.2 3.5V20l-4-2.5M10 19.5 12 22l2-2.5" />
      <path d={hex(12, 9, 1.8)} {...F} />
    </>
  ),
  sparkles: (
    <>
      <path d="m11 3 1.9 5.6L18.5 10.5l-5.6 1.9L11 18l-1.9-5.6L3.5 10.5l5.6-1.9Z" />
      <path d="M19 15v6M16 18h6" />
    </>
  ),
  wand: (
    <>
      <path d="m3 21 12-12" />
      <path d="m13 7 2-2 2 2-2 2Z" {...F} />
      <path d="M18 2.5v3M16.5 4h3M20.5 9.5v3M19 11h3" />
    </>
  ),
  bot: (
    <>
      <path d="M4.5 8h15v12h-15Z" />
      <path d="M12 3.5V8M2.5 12.5v4M21.5 12.5v4M9 16h6" />
      <path d="M8.5 11.25h2v2h-2ZM13.5 11.25h2v2h-2Z" {...F} />
    </>
  ),

  /* ---- business ---- */
  users: (
    <>
      <circle cx="9" cy="8" r="3.75" />
      <path d="M2 20.5c.8-3.8 3.4-5.75 7-5.75s6.2 1.95 7 5.75" />
      <path d="M15.5 4.5a3.75 3.75 0 0 1 0 7M18 15c2.2.7 3.5 2.6 4 5.5" />
    </>
  ),
  building: (
    <>
      <path d="M4.5 21V3h10v18M14.5 9h5v12M2.5 21h19" />
      <path d="M7.5 6.5h1.5v1.5H7.5ZM10.5 6.5H12v1.5h-1.5ZM7.5 10.5h1.5V12H7.5ZM10.5 10.5H12V12h-1.5ZM7.5 14.5h1.5V16H7.5ZM10.5 14.5H12V16h-1.5Z" {...F} />
    </>
  ),
  bank: (
    <>
      <path d="M2.5 9 12 3.5 21.5 9Z" />
      <path d="M5 9v9M9.75 9v9M14.25 9v9M19 9v9M2.5 21h19M3.5 18h17" />
    </>
  ),
  cart: (
    <>
      <path d="M2.5 3.5h3l2.4 11.5h11.1l2-8.5H6.4" />
      <path d="M8 18.5h2v2H8ZM16 18.5h2v2h-2Z" {...F} />
    </>
  ),
  card: (
    <>
      <path d="M2.5 5.5h19v13h-19Z" />
      <path d="M2.5 9.5h19" strokeWidth="2.5" />
      <path d="M5.5 15h5" />
    </>
  ),
  map: (
    <>
      <path d="M2.5 6 9 3.5l6 2.5 6.5-2.5V18L15 20.5 9 18l-6.5 2.5Z" />
      <path d="M9 3.5V18M15 6v14.5" />
    </>
  ),
  bell: (
    <>
      <path d="M5.5 16.5V11a6.5 6.5 0 0 1 13 0v5.5l2 2h-17Z" />
      <path d="M10 21.5h4" />
    </>
  ),
  support: (
    <>
      <path d="M3.5 14v-2a8.5 8.5 0 0 1 17 0v2" />
      <path d="M3.5 14h3.5v6H3.5ZM17 14h3.5v6H17Z" />
      <path d="M20.5 20c0 1.2-1.3 1.75-3.5 1.75h-3" />
    </>
  ),
  audit: (
    <>
      <path d="M11 21H4V3h9l5 5v2.5" />
      <path d="M13 3v5h5" />
      <circle cx="17" cy="17" r="4.5" />
      <path d="M17 14.75V17l1.75 1.25" />
    </>
  ),
  key: (
    <>
      <circle cx="7.5" cy="16.5" r="4.5" />
      <path d="M10.75 13.25 20.5 3.5M16.5 7.5l3 3M14 10l2 2" />
    </>
  ),
  lock: (
    <>
      <path d="M4.5 10.5h15v11h-15Z" />
      <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
      <path d="M11.25 14.5h1.5v3h-1.5Z" {...F} />
    </>
  ),
} satisfies Record<string, Glyph>;

/** GitHub mark (official, from GitHub's logo guidelines). */
const GITHUB =
  "M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z";
const LINKEDIN =
  "M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z";

export type IconName = keyof typeof glyphs | "github" | "linkedin";

export function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  const cls = `ke-icon${className ? ` ${className}` : ""}`;
  if (name === "github" || name === "linkedin")
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
        <path d={name === "github" ? GITHUB : LINKEDIN} />
      </svg>
    );
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={cls}
      aria-hidden="true"
    >
      {glyphs[name]}
    </svg>
  );
}
