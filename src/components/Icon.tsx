import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  Boxes,
  ChartNoAxesCombined,
  Check,
  Cloud,
  CodeXml,
  Cpu,
  Database,
  Gauge,
  Globe,
  HardDrive,
  Landmark,
  Layers,
  Lock,
  Menu,
  Network,
  Package,
  Puzzle,
  Rocket,
  Satellite,
  ScanEye,
  Server,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  SquareTerminal,
  Waypoints,
  X,
  Zap,
  Sparkles,
  Building,
  Search,
  CircleCheck,
  CircleDashed,
  LoaderCircle,
  ChevronDown,
  Users,
  Headset,
  FileClock,
  KeyRound,
  ArrowUpRight,
  CornerDownLeft,
  Bot,
  WandSparkles,
  CreditCard,
  Map as MapIcon,
  Clock,
  type LucideIcon,
} from "lucide-react";

/** Lucide has no brand icons in v1, so GitHub is drawn by hand. */
function GithubMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

function LinkedinMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}

const icons = {
  eye: ScanEye,
  route: Waypoints,
  scale: ChartNoAxesCombined,
  network: Network,
  plug: Puzzle,
  shield: ShieldCheck,
  bolt: Zap,
  layers: Layers,
  code: CodeXml,
  arrow: ArrowRight,
  check: Check,
  book: BookOpen,
  terminal: SquareTerminal,
  menu: Menu,
  close: X,
  cart: ShoppingCart,
  bank: Landmark,
  gauge: Gauge,
  bell: Bell,
  disk: HardDrive,
  server: Server,
  cloud: Cloud,
  rocket: Rocket,
  boxes: Boxes,
  activity: Activity,
  cpu: Cpu,
  lock: Lock,
  globe: Globe,
  satellite: Satellite,
  database: Database,
  settings: Settings2,
  package: Package,
  sparkles: Sparkles,
  building: Building,
  search: Search,
  done: CircleCheck,
  planned: CircleDashed,
  progress: LoaderCircle,
  chevron: ChevronDown,
  users: Users,
  support: Headset,
  audit: FileClock,
  key: KeyRound,
  external: ArrowUpRight,
  enter: CornerDownLeft,
  bot: Bot,
  wand: WandSparkles,
  card: CreditCard,
  map: MapIcon,
  clock: Clock,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons | "github" | "linkedin";

export function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  if (name === "github") return <GithubMark size={size} className={className} />;
  if (name === "linkedin") return <LinkedinMark size={size} className={className} />;
  const Cmp = icons[name];
  return <Cmp size={size} strokeWidth={1.6} className={className} aria-hidden="true" />;
}
