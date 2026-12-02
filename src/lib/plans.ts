import { contactLink, site } from "./site";

/**
 * Plans shown on /pricing. Paid tiers are not live yet: they carry an availability
 * label instead of a price. Set `price` once pricing is decided.
 */
export interface Plan {
  id: string;
  name: string;
  price: string;
  priceNote: string;
  availability: "Available now" | "Early access" | "Planned";
  description: string;
  cta: { label: string; href: string; external?: boolean };
  highlight?: boolean;
  includesFrom?: string;
  features: string[];
}

export const plans: Plan[] = [
  {
    id: "community",
    name: "Community",
    price: "Free",
    priceNote: `Open source · ${site.license} licence`,
    availability: "Available now",
    description: "Everything on this site today, self-hosted in your own cluster.",
    cta: { label: "Deploy now", href: "/get-started/" },
    features: [
      "Metrics collection at node, pod and container level",
      "Scaling and metric-aware scheduling",
      "Adaptive traffic routing",
      "SPI & extensions, with Slack/Teams/email alerts",
      "Multi-node coordination",
      "Web console",
      "Community support on GitHub",
    ],
  },
  {
    id: "cloud",
    name: "Cloud",
    price: "Coming soon",
    priceNote: "Usage-based billing",
    availability: "Early access",
    description: "A hosted console with history and team accounts. You run only the agent.",
    cta: { label: "Join the waitlist", href: contactLink("Cloud early access"), external: true },
    highlight: true,
    includesFrom: "Community",
    features: [
      "Hosted, always-up-to-date console",
      "Historical telemetry and trend baselines",
      "Team accounts with roles",
      "Self-serve billing and invoices",
      "Email support",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    priceNote: "Annual agreement",
    availability: "Planned",
    description: "For regulated, multi-cluster and air-gapped environments.",
    cta: { label: "Talk to us", href: "/enterprise/" },
    includesFrom: "Cloud",
    features: [
      "SSO/SAML and fine-grained RBAC",
      "Audit log for every automated action",
      "Multi-cluster console",
      "Air-gapped installs",
      "Approval workflows for automated actions",
      "Support with an SLA and a named engineer",
    ],
  },
];

export type Cell = boolean | string;

export const comparison: { group: string; rows: { label: string; values: [Cell, Cell, Cell] }[] }[] = [
  {
    group: "Platform",
    rows: [
      { label: "Metrics collection (node, pod, container)", values: [true, true, true] },
      { label: "Scaling & scheduling", values: [true, true, true] },
      { label: "Adaptive traffic routing", values: [true, true, true] },
      { label: "SPI & extensions", values: [true, true, true] },
      { label: "Multi-node coordination", values: [true, true, true] },
      { label: "Nodes", values: ["Unlimited", "Usage-based", "Unlimited"] },
    ],
  },
  {
    group: "Insights",
    rows: [
      { label: "Rule-based pod recommendations", values: [true, true, true] },
      { label: "Historical baselines", values: [false, true, true] },
      { label: "Approval workflows", values: [false, false, true] },
    ],
  },
  {
    group: "Security & operations",
    rows: [
      { label: "Data stays in your cluster", values: [true, "Metrics only", true] },
      { label: "Team accounts & roles", values: [false, true, true] },
      { label: "SSO / SAML", values: [false, false, true] },
      { label: "Audit log", values: [false, false, true] },
      { label: "Air-gapped install", values: [false, false, true] },
    ],
  },
  {
    group: "Support",
    rows: [
      { label: "Support channel", values: ["GitHub", "Email", "Dedicated"] },
      { label: "Response-time SLA", values: [false, false, true] },
    ],
  },
];

export const pricingFaq: { q: string; a: string }[] = [
  {
    q: "Is KernelEye really free?",
    a: `Yes. The Community edition is open source under the ${site.license} licence and includes every capability available today. You can run it on as many nodes as you like.`,
  },
  {
    q: "When will Cloud and Enterprise be available?",
    a: "Both are planned. Cloud will open to early-access users first. Join the waitlist and we will contact you when a spot opens.",
  },
  {
    q: "How will billing work?",
    a: "The hosted Cloud plan is planned to use usage-based billing with monthly invoices. Exact pricing will be published before launch, and the Community edition will stay free.",
  },
  {
    q: "Does my telemetry leave the cluster?",
    a: "Not with Community or Enterprise: everything runs inside your cluster. Cloud sends aggregated metrics to the hosted console. Payloads and secrets never leave the cluster.",
  },
  {
    q: "Can I move from Community to a paid plan later?",
    a: "Yes. Paid plans use the same in-cluster agent, so upgrading means connecting it rather than reinstalling.",
  },
];
