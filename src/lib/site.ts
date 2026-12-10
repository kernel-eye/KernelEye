import type { IconName } from "@/components/Icon";
import { features } from "./features";

export const site = {
  name: "KernelEye",
  tagline: "Sidecar-less, runtime-aware orchestration for Kubernetes",
  description:
    "KernelEye measures DNS, TCP, scheduling and disk latency inside the Linux kernel with eBPF, then uses that telemetry to route traffic, scale workloads and coordinate nodes. No sidecars, no application changes.",
  repo: "https://github.com/25-26J-434/k8s-runtime-aware-ebpf-orchestration",
  /** Open-source licence of the product repo. Change it here and every page follows. */
  license: "MIT",
};

/** The peer-reviewed paper behind KernelEye (metadata from its Crossref record). */
export const paper = {
  title: "Architectural Optimization Of Kubernetes Using Intelligent Telemetry Via eBPF",
  authors: [
    "Irushi Gunawardana",
    "Panchali Samarasinghe",
    "Ishini Aponso",
    "Kavishka Chandrasekara",
    "Dharshana Kasthurirathna",
    "Vishan Jayasinghearachchi",
  ],
  venue: "ICCAI 2026",
  venueFull: "2026 12th International Conference on Computing and Artificial Intelligence",
  proceedings: "Proceedings of the 2026 12th International Conference on Computing and Artificial Intelligence",
  location: "Okinawa, Japan",
  year: 2026,
  pages: "122–128",
  publisher: "ACM",
  licence: "CC BY 4.0",
  doi: "10.1145/3821244.3821394",
  url: "https://dl.acm.org/doi/10.1145/3821244.3821394",
};

export const paperBibtex = `@inproceedings{gunawardana2026kerneleye,
  title     = {Architectural Optimization Of Kubernetes Using Intelligent Telemetry Via eBPF},
  author    = {Gunawardana, Irushi and Samarasinghe, Panchali and Aponso, Ishini and Chandrasekara, Kavishka and Kasthurirathna, Dharshana and Jayasinghearachchi, Vishan},
  booktitle = {Proceedings of the 2026 12th International Conference on Computing and Artificial Intelligence},
  series    = {ICCAI 2026},
  pages     = {122--128},
  year      = {2026},
  publisher = {ACM},
  address   = {New York, NY, USA},
  doi       = {10.1145/3821244.3821394}
}`;

/**
 * Addresses shown in the installation guide. Placeholders for now, because the current
 * registry and repository addresses contain the project number. Set the real values here.
 */
export const install = {
  chart: "oci://<registry>/charts/kerneleye",
  source: "<kerneleye-repository-url>",
  sourceDir: "kerneleye",
};

export const repoFile =(path: string) => `${site.repo}/blob/main/${path}`;
export const repoTree = (path: string) => `${site.repo}/tree/main/${path}`;
/** Pre-filled GitHub issue, used as the contact channel until a sales inbox exists. */
export const contactLink = (subject: string) =>
  `${site.repo}/issues/new?title=${encodeURIComponent(subject)}&labels=${encodeURIComponent("contact")}`;

export interface MenuLink {
  label: string;
  href: string;
  icon: IconName;
  description: string;
  badge?: string;
}

export interface NavEntry {
  label: string;
  href?: string;
  items?: MenuLink[];
}

export const productMenu: MenuLink[] = features.map((f) => ({
  label: f.name,
  href: `/features/${f.slug}/`,
  icon: f.icon,
  description: f.summary,
}));

export const resourcesMenu: MenuLink[] = [
  { label: "Installation guide", href: "/get-started/", icon: "rocket", description: "Install KernelEye on your cluster with Helm." },
  { label: "Architecture", href: "/architecture/", icon: "layers", description: "How data flows from kernel to cluster." },
  { label: "Documentation", href: "/docs/", icon: "book", description: "Guides, references and runbooks." },
  { label: "Research paper", href: "/about/#paper", icon: "sparkles", description: "Our peer-reviewed paper, ICCAI 2026 (ACM)." },
  { label: "About", href: "/about/", icon: "users", description: "The idea and the team behind it." },
];

export const primaryNav: NavEntry[] = [
  { label: "Product", items: productMenu },
  { label: "Use Cases", href: "/use-cases/" },
  { label: "Pricing", href: "/pricing/" },
  { label: "Enterprise", href: "/enterprise/" },
  { label: "Resources", items: resourcesMenu },
];

/** Everything the Ctrl+K search can jump to. */
export const searchIndex: { label: string; href: string; icon: IconName; group: string; keywords?: string }[] = [
  { label: "Home", href: "/", icon: "eye", group: "Pages" },
  ...productMenu.map((m) => ({ label: m.label, href: m.href, icon: m.icon, group: "Product", keywords: m.description })),
  { label: "Use cases", href: "/use-cases/", icon: "boxes", group: "Pages", keywords: "scenarios examples industries" },
  { label: "Pricing", href: "/pricing/", icon: "card", group: "Pages", keywords: "plans billing cost free" },
  { label: "Enterprise", href: "/enterprise/", icon: "building", group: "Pages", keywords: "sso saml audit support sla" },
  ...resourcesMenu.map((m) => ({ label: m.label, href: m.href, icon: m.icon, group: "Resources", keywords: m.description })),
];
