import type { IconName } from "@/components/Icon";

export interface FeaturePart {
  icon: IconName;
  title: string;
  /** What this part does. */
  what: string;
  /** How you use it, step by step. */
  how: string[];
}

export interface Feature {
  slug: string;
  icon: IconName;
  name: string;
  /** One-line card summary for the home page. */
  summary: string;
  /** Hero headline on the feature page. */
  headline: string;
  intro: string;
  highlights: { title: string; body: string }[];
  steps: string[];
  /** Optional sub-sections, each explained separately (what it does / how to use it). */
  parts?: FeaturePart[];
  /** Links into the on-site documentation (/docs/...). */
  docs: { label: string; href: string }[];
}

export const features: Feature[] = [
  {
    slug: "metrics",
    icon: "activity",
    name: "Metrics Collection",
    summary:
      "Collects DNS, TCP, CPU scheduling and disk I/O metrics in the kernel at node, pod and container level.",
    headline: "Metrics at node, pod and container level",
    intro:
      "KernelEye attaches eBPF programs to the Linux kernel on every node. They time kernel events in nanoseconds and pass them to the KernelEye agent, which links each event to the node, pod and container it came from. These metrics drive coordination, scaling, scheduling and routing. Your workloads run unmodified: no SDK, no sidecar, no restart.",
    highlights: [
      {
        title: "Node level",
        body: "CPU, memory and network counters, TCP/UDP socket counts, packet distribution, NAT connection tracking and node disk latency.",
      },
      {
        title: "Pod level",
        body: "DNS latency, TCP connection time, round-trip time, retransmits and packet loss for each pod.",
      },
      {
        title: "Container level",
        body: "CPU scheduling delay and disk read/write operations, bytes and latency for each container.",
      },
      {
        title: "Nanosecond precision",
        body: "Events are timed inside the kernel itself, so latency figures are exact rather than sampled estimates.",
      },
      {
        title: "Find noisy neighbours",
        body: "Per-container scheduler and disk figures show which workload is slowing down a shared node.",
      },
      {
        title: "Use them anywhere",
        body: "View metrics live in the console, or export them to Prometheus and your existing dashboards.",
      },
    ],
    steps: [
      "eBPF programs attach to kernel hooks after the kernel verifies they are safe.",
      "Kernel events are passed to the KernelEye agent on the node.",
      "The agent tags each event with its node, pod and container and aggregates min, average and max.",
      "Metrics are shared with coordination, scaling, routing and the console.",
    ],
    docs: [
      { label: "Metrics collection", href: "/docs/metrics/" },
      { label: "Metric attribution", href: "/docs/metric-attribution/" },
      { label: "eBPF programs", href: "/docs/ebpf-programs/" },
    ],
  },
  {
    slug: "scaling",
    icon: "scale",
    name: "Scaling & Scheduling",
    summary:
      "Scale deployments on live latency metrics, and let the KernelEye scheduler place each new pod on the node performing best right now.",
    headline: "Scale on real metrics, place pods on the best nodes",
    intro:
      "CPU and memory tell you how busy a pod is, not how slow it feels to users. KernelEye scales deployments on the latency metrics it collects from the kernel. When it adds replicas, the KernelEye scheduler scores every node on its live network and disk metrics and places each new pod on the node that is performing best at that moment.",
    highlights: [
      {
        title: "Scale on latency",
        body: "Scale on DNS latency, TCP round-trip time, retransmissions, or disk read and write latency.",
      },
      {
        title: "Simple rules",
        body: "Choose a metric, a threshold, a step size and minimum and maximum replicas for each deployment.",
      },
      {
        title: "5-second control loop",
        body: "Every enabled rule is checked against the latest metrics every five seconds.",
      },
      {
        title: "Metric-aware scheduler",
        body: "The scheduler ranks nodes by live DNS, RTT, TCP and disk metrics, and avoids crowded nodes.",
      },
      {
        title: "Works together",
        body: "Scaling decides how many pods to run. Scheduling decides where they run. Both use the same metrics.",
      },
      {
        title: "Full history",
        body: "The console shows current replicas, the metric value that triggered each change and the last scaling action.",
      },
    ],
    steps: [
      "Create a scaling rule for a deployment in the console.",
      "Every 5 seconds the controller compares live metrics with the rule.",
      "When the rule matches, the deployment scales within its minimum and maximum limits.",
      "The KernelEye scheduler places each new pod on the best-scoring node.",
    ],
    parts: [
      {
        icon: "scale",
        title: "Scaling",
        what: "Decides how many replicas a deployment needs, based on the latency users actually experience.",
        how: [
          "Open Scaling in the console and pick a deployment.",
          "Choose the metric (for example DNS latency) and the threshold.",
          "Set the step size and the minimum and maximum replicas.",
          "Enable the rule. It is checked every five seconds.",
        ],
      },
      {
        icon: "server",
        title: "Scheduling",
        what: "Decides which node each new pod runs on, by scoring nodes on their live network and disk metrics.",
        how: [
          "Turn on the KernelEye scheduler for the scaling rule.",
          "When new pods are created, every node is scored on current metrics.",
          "Crowded nodes and nodes already receiving pods are penalised.",
          "The pod is placed on the highest-scoring node.",
        ],
      },
    ],
    docs: [
      { label: "Autoscaling", href: "/docs/autoscaling/" },
      { label: "Scheduling", href: "/docs/scheduling/" },
    ],
  },
  {
    slug: "routing",
    icon: "route",
    name: "Adaptive Traffic Routing",
    summary:
      "When a service slows down, new connections are steered to the healthiest backend pod inside the kernel, with no proxy in the path.",
    headline: "Route around slow pods and busy nodes",
    intro:
      "A routing policy names a service, a group of candidate backend pods and a health threshold. When the threshold is crossed, KernelEye ranks the candidates by their live metrics and redirects new connections to the healthiest one inside the kernel. The redirect is shared with every node and removes itself after a set time.",
    highlights: [
      {
        title: "Health you can trust",
        body: "Pods are judged on their DNS latency, and nodes on their disk latency, so traffic moves away from what is actually slow.",
      },
      {
        title: "Best-pod selection",
        body: "Candidate pods are ranked by live metrics and the best one receives new connections.",
      },
      {
        title: "No proxy",
        body: "The redirect happens when a connection opens, inside the kernel. No extra hop and no change to the client.",
      },
      {
        title: "Cluster-wide",
        body: "Multi-node coordination shares every redirect with all nodes, so every client agrees on the target.",
      },
      {
        title: "Removes itself",
        body: "Each redirect expires after a set time and normal load balancing returns automatically.",
      },
      {
        title: "Trigger it your way",
        body: "Evaluate a policy from the console, on a schedule, or from your alerting system.",
      },
    ],
    steps: [
      "Create a policy for a service and a group of candidate backend pods.",
      "Trigger an evaluation from the console, a schedule or an alert.",
      "If the threshold is crossed, the healthiest candidate is chosen and the redirect is shared with every node.",
      "When the time limit passes the redirect is removed.",
    ],
    docs: [
      { label: "Adaptive traffic routing", href: "/docs/traffic-routing/" },
      { label: "Connection topology", href: "/docs/topology/" },
    ],
  },
  {
    slug: "extensions",
    icon: "plug",
    name: "SPI & Extensions",
    summary:
      "A unified, bidirectional Service Provider Interface (SPI). Extensions are plugins built on it, added without changing the core code.",
    headline: "Add new features as plugins",
    intro:
      "KernelEye has two parts that work together. The SPI is the single, fixed interface that every plugin connects to. An extension is a plugin that uses the SPI to add a new capability, such as alerts or an integration with another tool. Because extensions only depend on the SPI, you can add them without editing KernelEye's core code.",
    highlights: [
      {
        title: "One unified interface",
        body: "Collectors, alerting and integrations all connect through the same SPI.",
      },
      {
        title: "Bidirectional",
        body: "Extensions receive metrics and settings from KernelEye and can send actions back to it.",
      },
      {
        title: "No core changes",
        body: "A new extension is its own plugin. Register it and it runs. The core agent and console stay unchanged.",
      },
      {
        title: "Settings page included",
        body: "An extension describes its settings, and the console builds its configuration page automatically.",
      },
    ],
    steps: [
      "Write an extension as a separate plugin that implements the SPI.",
      "Describe its settings so the console can show a configuration page.",
      "Register the plugin. No other code changes are needed.",
      "Configure and enable it from the Extensions page in the console.",
    ],
    parts: [
      {
        icon: "layers",
        title: "SPI (Service Provider Interface)",
        what: "The SPI is the contract between KernelEye and its plugins. It is unified, because every plugin uses the same interface, and bidirectional, because data flows both ways: KernelEye gives plugins metrics and settings, and plugins can send actions back. The core only talks to plugins through the SPI, so it never needs to know about a specific plugin.",
        how: [
          "KernelEye starts and loads every plugin listed in its registry.",
          "Each plugin is given its name, its settings and access to live metrics through the SPI.",
          "The plugin runs and can send alerts or actions back through the SPI.",
          "When settings change in the console, the new values reach the plugin through the SPI.",
        ],
      },
      {
        icon: "plug",
        title: "Extensions (plugins)",
        what: "An extension is a plugin that adds a capability on top of the SPI. KernelEye ships with a Notification extension that sends threshold alerts to Slack, Microsoft Teams, webhooks and email. You can write your own for any tool or workflow.",
        how: [
          "Create a new plugin package that implements the SPI's two methods: a name and a run function.",
          "Add a settings description so the console can render a form for it.",
          "Add the plugin to the extension registry. The core code is not edited.",
          "Deploy, then open Extensions in the console to configure, test and enable it.",
        ],
      },
    ],
    docs: [
      { label: "SPI & extensions", href: "/docs/spi-extensions/" },
      { label: "Notifications", href: "/docs/notifications/" },
    ],
  },
  {
    slug: "coordination",
    icon: "network",
    name: "Multi-Node Coordination",
    summary:
      "Nodes share metrics and coordinate routing and scaling decisions directly with each other, with no central controller in the path.",
    headline: "Nodes that coordinate their own decisions",
    intro:
      "Each KernelEye node runs a peer daemon that talks directly to the other nodes. Nodes share their latest metrics, agree on routing redirects and pass scheduling hints, so a decision made on one node is known across the whole cluster. Messages are sent as broadcast, unicast or multicast instead of going through a central controller.",
    highlights: [
      {
        title: "Shared metrics",
        body: "Every node publishes a summary of its own metrics, so each node has an up-to-date view of the whole cluster.",
      },
      {
        title: "Coordinated routing",
        body: "When adaptive routing picks a new backend, the redirect is shared with every node so all clients agree on the target.",
      },
      {
        title: "Coordinated scaling",
        body: "Nodes exchange load and latency so the scheduler can place new pods where there is headroom.",
      },
      {
        title: "Three delivery modes",
        body: "Broadcast to all nodes, unicast to one node, or multicast to a chosen group of nodes.",
      },
      {
        title: "Discovery & peer health",
        body: "Nodes find each other automatically and the health of every peer is tracked continuously.",
      },
      {
        title: "Message log",
        body: "Every sent and received message, with per-peer statistics, is visible in the console for audit and debugging.",
      },
    ],
    steps: [
      "A KernelEye agent starts on each node.",
      "Nodes discover each other and exchange a handshake.",
      "Metrics, routing and scaling components publish updates to their peers.",
      "Each receiving node applies the decision locally and logs the message.",
    ],
    docs: [
      { label: "Multi-node coordination", href: "/docs/multi-node-coordination/" },
      { label: "Architecture", href: "/docs/architecture/" },
    ],
  },
];

export const getFeature = (slug: string) => features.find((f) => f.slug === slug);
