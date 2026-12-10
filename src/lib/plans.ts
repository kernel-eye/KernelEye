import { contactLink, site } from "./site";

/**
 * Plans shown on /pricing: the open-core model. Community is the free open-source core;
 * Enterprise and Cloud Marketplace are priced per server per month; OEM is a partner agreement.
 * Paid tiers are not live yet, so each carries an availability label.
 */
export interface Plan {
  id: string;
  name: string;
  price: string;
  /** Shown after the price, e.g. "/ server / month". */
  priceUnit?: string;
  priceNote: string;
  availability: "Available now" | "Early access" | "Planned";
  description: string;
  cta: { label: string; href: string; external?: boolean };
  highlight?: boolean;
  /** Small label on the card's top edge, e.g. "Recommended". */
  badge?: string;
  includesFrom?: string;
  features: string[];
}

export const plans: Plan[] = [
  {
    id: "community",
    name: "Community",
    price: "$0",
    priceNote: `Free forever · ${site.license} licence`,
    availability: "Available now",
    description: "The open-source core, self-hosted in your cluster.",
    cta: { label: "Deploy now", href: "/get-started/" },
    features: [
      "Node, pod & container metrics",
      "Scaling & smart scheduling",
      "Adaptive traffic routing",
      "Plugins with Slack/Teams alerts",
      "Web console",
      "Community support",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "$25",
    priceUnit: "/ server / month",
    priceNote: "Self-hosted · billed annually",
    availability: "Early access",
    description: "Governance and support for production teams.",
    cta: { label: "Talk to us", href: "/enterprise/" },
    highlight: true,
    badge: "Recommended",
    includesFrom: "Community",
    features: [
      "SSO/SAML & RBAC",
      "Audit log & approvals",
      "Multi-cluster console",
      "Air-gapped installs",
      "SLA & a named engineer",
    ],
  },
  {
    id: "marketplace",
    name: "Cloud Marketplace",
    price: "$30",
    priceUnit: "/ server / month",
    priceNote: "Billed monthly by your cloud",
    availability: "Planned",
    description: "Buy on AWS, Azure or Google Cloud.",
    cta: { label: "Join the waitlist", href: contactLink("Cloud Marketplace early access"), external: true },
    includesFrom: "Enterprise",
    features: [
      "One-click marketplace install",
      "On your existing cloud bill",
      "Counts toward committed spend",
      "Hosted console & history",
      "Managed upgrades",
    ],
  },
  {
    id: "oem",
    name: "OEM",
    price: "Custom",
    priceNote: "Partner agreement",
    availability: "Planned",
    description: "For cloud and telecom partners.",
    cta: { label: "Become a partner", href: contactLink("OEM partnership"), external: true },
    includesFrom: "Enterprise",
    features: [
      "Embed & white-label rights",
      "Volume licensing",
      "Partner engineering team",
      "Joint roadmap & co-marketing",
    ],
  },
];

export type Cell = boolean | string;

export const comparison: { group: string; rows: { label: string; values: [Cell, Cell, Cell, Cell] }[] }[] = [
  {
    group: "Platform",
    rows: [
      { label: "Metrics collection (node, pod, container)", values: [true, true, true, true] },
      { label: "Scaling & scheduling", values: [true, true, true, true] },
      { label: "Adaptive traffic routing", values: [true, true, true, true] },
      { label: "SPI & extensions", values: [true, true, true, true] },
      { label: "Multi-node coordination", values: [true, true, true, true] },
      { label: "Price", values: ["$0", "$25 / server / mo", "$30 / server / mo", "Custom"] },
    ],
  },
  {
    group: "Insights",
    rows: [
      { label: "Rule-based pod recommendations", values: [true, true, true, true] },
      { label: "Historical baselines", values: [false, true, true, true] },
      { label: "Approval workflows", values: [false, true, true, true] },
    ],
  },
  {
    group: "Security & operations",
    rows: [
      { label: "Data stays in your cluster", values: [true, true, "Console metrics only", true] },
      { label: "SSO / SAML & RBAC", values: [false, true, true, true] },
      { label: "Audit log", values: [false, true, true, true] },
      { label: "Air-gapped install", values: [false, true, false, true] },
      { label: "Billed on your cloud bill", values: [false, false, true, false] },
      { label: "White-label & embedding", values: [false, false, false, true] },
    ],
  },
  {
    group: "Support",
    rows: [
      { label: "Support channel", values: ["GitHub", "Dedicated", "Dedicated", "Partner engineering"] },
      { label: "Response-time SLA", values: [false, true, true, true] },
    ],
  },
];

export const pricingFaq: { q: string; a: string }[] = [
  {
    q: "Is KernelEye really free?",
    a: `Yes. KernelEye is open core: the Community edition is open source under the ${site.license} licence and includes every core capability. You can run it on as many servers as you like, and it will stay free.`,
  },
  {
    q: "How does billing work?",
    a: "Enterprise is $25 per server per month, billed annually under a self-hosted licence. Cloud Marketplace is $30 per server per month, billed monthly through your AWS, Azure or Google Cloud account. OEM partners agree custom terms.",
  },
  {
    q: "What counts as a server?",
    a: "Each Kubernetes node running the KernelEye agent counts as one server. The agent runs as one pod per node, so the count matches your node count.",
  },
  {
    q: "When will the paid plans be available?",
    a: "Enterprise opens to early-access customers first, followed by Cloud Marketplace and OEM. Talk to us or join the waitlist and we will contact you when a spot opens.",
  },
  {
    q: "Does my telemetry leave the cluster?",
    a: "Not with Community, Enterprise or OEM: everything runs inside your infrastructure. With Cloud Marketplace, only aggregated metrics go to the hosted console. Payloads and secrets never leave the cluster.",
  },
  {
    q: "Can I move from Community to a paid plan later?",
    a: "Yes. Every plan uses the same in-cluster agent, so upgrading means adding a licence rather than reinstalling.",
  },
];
