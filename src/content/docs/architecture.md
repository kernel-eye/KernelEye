---
title: Architecture
description: The components of KernelEye, where each one runs, and how they talk to each other.
section: Concepts
order: 1
---
KernelEye is a closed loop. eBPF programs observe the kernel on every node, a per-node daemon turns raw events into pod-aware metrics, and engines in the same daemon act on those metrics across the cluster.

:::diagram architecture

## Components

### eBPF daemon (`ebpf-daemon` DaemonSet)

One daemon pod runs on every node. It is the core of KernelEye and does most of the work:

- Loads and attaches the eBPF programs, and reads their ring buffers. See [eBPF programs](/docs/ebpf-programs/).
- Links each kernel event to its pod and container. See [Metric attribution](/docs/metric-attribution/).
- Keeps a cluster-wide view of metrics and health by exchanging updates with the daemons on other nodes. See [Multi-node coordination](/docs/multi-node-coordination/).
- Runs the autoscaling controller, the routing engine, health monitoring and the extensions.
- Serves the REST and WebSocket API on port 8080. See [REST API](/docs/rest-api/).

The daemon runs privileged on the host network and in the host PID namespace, with the `SYS_ADMIN`, `SYS_PTRACE`, `NET_ADMIN` and `BPF` capabilities. It mounts `/sys/fs/bpf`, `/sys/kernel/debug`, `/lib/modules`, `/usr/src` and the host cgroup tree (read-only, at `/host/sys/fs/cgroup`).

### Scheduler (`kerneleye-scheduler` Deployment)

A secondary Kubernetes scheduler. It only handles pods that set `schedulerName: kerneleye-scheduler`. It subscribes to each node's metrics over the daemon's WebSocket stream (`/api/metrics/ws`) and binds each pending pod to the best-scoring node. See [Scheduling](/docs/scheduling/).

### Console (`kerneleye-ui` Deployment)

A React web app served by nginx on port 80. nginx forwards `/api`, `/ws` and `/metrics` to the `ebpf-daemon` Service, so the browser only needs to reach the console. See [Web console](/docs/web-console/).

### MongoDB (`kerneleye-mongo` StatefulSet)

Stores the configuration that must survive restarts and be shared by every daemon: scaling rules (`scaling_rules`), routing policies (`routing_policies`) and notification settings (`extension_notification_config`). Metrics are not stored in MongoDB; they live in daemon memory.

## How the parts communicate

| From | To | How | Used for |
|---|---|---|---|
| eBPF programs | Daemon | Ring buffers and BPF maps | Kernel events |
| Daemon | eBPF program | BPF hash map (`dnat_map`) | Connect-time redirect entries |
| Daemon | Other daemons | HTTP `POST` to `http://<node-ip>:8080/receive` | Metrics and health updates every 5 seconds |
| Daemon | Kubernetes API | ServiceAccount `ebpf-daemon` | Pod and node metadata, scaling, routing changes |
| Daemon | MongoDB | MongoDB driver | Rules, policies, settings; change stream on rules |
| Scheduler | Daemon | WebSocket `ws://ebpf-daemon.<namespace>.svc.<domain>:8080/api/metrics/ws` | Live node metrics |
| Scheduler | Kubernetes API | ServiceAccount `kerneleye-scheduler` | Pod binding |
| Console | Daemon | nginx proxy to the `ebpf-daemon` Service | REST and WebSocket API |

The `ebpf-daemon` Service uses `ClientIP` session affinity. A browser always talks to the same daemon pod, which answers cluster-wide questions from its shared view and node-local questions about its own node.

## Where decisions are made

Every daemon evaluates every scaling rule and every automatic routing policy. To make sure only one daemon acts, each action is first claimed with an atomic update in MongoDB, and a claim blocks other daemons for a cooldown of 30 seconds. There is no central controller in the data path.

| Decision | Made by | Applied through |
|---|---|---|
| Scale a Deployment | Any daemon that wins the claim | Kubernetes API (`Deployment.spec.replicas`) |
| Redirect a service | The daemon that evaluates the policy | A `CiliumLocalRedirectPolicy` (`local` scope) or the Service selector (`cluster` scope) |
| Place a pod | The scheduler | Kubernetes pod binding |
| Send an alert | The notification extension | Webhooks and SMTP |

## Permissions

The daemon's ClusterRole grants:

| API group | Resources | Verbs |
|---|---|---|
| core | nodes, pods, services, endpoints, namespaces | get, list, watch, patch, update |
| core | pods/log | get, list |
| core | configmaps | get, list, watch, create, update |
| apps | deployments, replicasets, daemonsets | get, list, watch, update, patch, delete |
| discovery.k8s.io | endpointslices | get, list, watch, patch, update |
| cilium.io | ciliumlocalredirectpolicies | get, list, watch, create, update, patch, delete |

It does not grant `delete` on pods. See [Pod restart from the console](/docs/install-helm/#pod-restart-from-the-console) to allow the console's restart actions.

The scheduler's ClusterRole grants `get`, `list` and `watch` on nodes and pods, and `create` on `pods/binding` and `events`.

## Design principles

- **Sidecar-less.** One DaemonSet per node replaces a proxy in every pod. No injected containers, no per-replica overhead.
- **Zero application impact.** Telemetry is collected in the kernel. Applications run unmodified.
- **Safe by construction.** Every eBPF program passes the kernel verifier before it loads.
- **Degrades gracefully.** If one eBPF program fails to load, the daemon logs a warning and keeps running without it. DNS latency is the only program the daemon cannot start without.
- **Extensible.** New capabilities plug in through the [SPI](/docs/spi-extensions/) without changing the core.
