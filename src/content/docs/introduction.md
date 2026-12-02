---
title: Introduction
description: What KernelEye is, what it does, and how the documentation is organised.
section: Getting started
order: 1
---
KernelEye is sidecar-less, runtime-aware orchestration for Kubernetes. It measures DNS, TCP, CPU scheduling and disk latency inside the Linux kernel with eBPF, links every measurement to the node, pod and container it came from, and uses those numbers to route traffic, scale deployments, place pods and alert you.

Your workloads run unmodified. There is no SDK, no sidecar and no restart. One agent runs on each node as a DaemonSet.

## What KernelEye does

| Capability | What you get | Page |
|---|---|---|
| Metrics | DNS latency, TCP connect latency, smoothed RTT, retransmissions, packet loss, run-queue delay and disk I/O latency at node, pod and container level | [Metrics](/docs/metrics/) |
| Traffic routing | Policies that redirect a service to the healthiest backend pod when a latency threshold is crossed, then restore normal routing after a time limit | [Traffic routing](/docs/traffic-routing/) |
| Autoscaling | Rules that scale a Deployment up or down on kernel-measured latency, checked every 5 seconds | [Autoscaling](/docs/autoscaling/) |
| Scheduling | An optional secondary scheduler that places pods on the node with the best live network and disk metrics | [Scheduling](/docs/scheduling/) |
| Multi-node coordination | Each node shares its metrics and health with its peers directly, so every node has a cluster-wide view | [Multi-node coordination](/docs/multi-node-coordination/) |
| Health monitoring | Node and pod health scores, and alerts when pods fail, restart or slow down | [Health monitoring](/docs/health-monitoring/) |
| Extensions | A Service Provider Interface (SPI) for adding capabilities as plugins, without changing the core | [SPI and extensions](/docs/spi-extensions/) |
| Notifications | Threshold alerts to Discord, Microsoft Teams, Slack and email | [Notifications](/docs/notifications/) |
| Web console | Live dashboards, routing, scaling, health, topology and extension pages | [Web console](/docs/web-console/) |

## What gets installed

The Helm chart installs four components into one namespace (`ebpf-telemetry` in these docs):

| Component | Kubernetes resource | Purpose |
|---|---|---|
| eBPF daemon | DaemonSet `ebpf-daemon` | Loads the eBPF programs on every node, collects metrics, and serves the REST and WebSocket API, routing, autoscaling, health monitoring and extensions. |
| Scheduler | Deployment `kerneleye-scheduler` | Places pods using live metrics. Only pods that set `schedulerName: kerneleye-scheduler` use it. |
| Console | Deployment `kerneleye-ui` | The web interface. It forwards `/api`, `/ws` and `/metrics` requests to the daemon. |
| MongoDB | StatefulSet `kerneleye-mongo` | Stores scaling rules, routing policies and notification settings. You can use an external MongoDB instead. |

See [Architecture](/docs/architecture/) for how they fit together.

## Requirements at a glance

- Kubernetes 1.26 or later, Helm 3.8 or later.
- Linux nodes on x86_64 (amd64) with kernel 5.8 or later and BTF (`/sys/kernel/btf/vmlinux`).
- Privileged pods allowed in the installation namespace.
- Port 8080 free on every node (the daemon uses the host network).
- A default StorageClass for the bundled MongoDB.
- Cilium with local redirect policies enabled, only if you use traffic routing with `local` scope.

## Where to start

1. [Quick start](/docs/quick-start/) installs KernelEye on a test cluster and shows your first metrics in about ten minutes.
2. [Installing with Helm](/docs/install-helm/) is the full installation guide for a real cluster.
3. [Architecture](/docs/architecture/) and [Data pipeline](/docs/data-pipeline/) explain how data moves from kernel hooks to decisions.
4. [REST API](/docs/rest-api/) lists every endpoint.

## Status of features

Most features are complete. A few are present in the API or console but do not yet change the cluster. These pages say so plainly where they apply:

- The eBPF pod actions (`traffic_control`, `connection_reset`, `priority_boost`, `drain_connections`, `block_traffic`, `trace_enable`) are a preview. The API describes the action but does not change the kernel datapath. See [Topology](/docs/topology/).
- The `isolate` pod action does not create a NetworkPolicy yet.
- The console renders a configuration page for the built-in Notification extension. Generating forms for other extensions from their `ui.json` is not implemented yet.

## License and source

KernelEye is open source under the MIT License. To report a bug or ask for a feature, open an issue in the KernelEye GitHub repository.
