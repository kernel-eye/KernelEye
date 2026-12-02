---
title: Web console
description: The pages of the KernelEye console, how to open it, and how it connects to the daemon.
section: Features
order: 9
---
The console is the KernelEye web interface. It shows live metrics and lets you manage routing policies, scaling rules, health thresholds and extensions.

## Open the console

```bash
kubectl -n ebpf-telemetry port-forward svc/kerneleye-ui 3000:80
```

Then open `http://localhost:3000`. For permanent access, use an Ingress, a `NodePort` or a `LoadBalancer`. See [Installing with Helm](/docs/install-helm/#open-the-console) and read [Security](/docs/security/) first: the console has no login.

The status at the bottom of the navigation shows **Live** when metrics are arriving.

## Pages

| Page | Path | What it does |
|---|---|---|
| Dashboard | `/dashboard` | Live node, pod and container metrics: DNS latency, network and TCP health (RTT, retransmissions, packet loss), CPU scheduling latency with P50, P95 and P99, disk I/O, CPU and memory. Choose the node and time window. |
| Routing | `/routing` | Create, edit, evaluate and expire [routing policies](/docs/traffic-routing/), and see each policy's status and history. |
| Scaling | `/scaling` | Create and manage [scaling rules](/docs/autoscaling/). Shows current replicas, the latest metric value, the last action, and where each Deployment's pods run. |
| Health | `/health` | Node and pod [health](/docs/health-monitoring/), alerts by severity and source, metric threshold configuration, and the **Down Pod** action. |
| Extensions | `/extensions` and `/extensions/{name}` | Lists every registered [extension](/docs/spi-extensions/). The Notification page configures [notifications](/docs/notifications/). |
| Topology | `/topology` | Live graph of pod-to-pod TCP connections, with a pod panel for logs and actions. See [Topology](/docs/topology/). |
| Federation | `/federation` | Cluster snapshot, a form for sending broadcast, unicast and multicast messages, and the live message log. See [Multi-node coordination](/docs/multi-node-coordination/). |

Two more pages are reachable by path: `/deployments` (Deployment status) and `/scheduling` (an overview of the metrics-aware scheduler).

## How the console reaches the daemon

The console container runs nginx. It serves the app and forwards these paths to the `ebpf-daemon` Service:

- `/api/...` (REST)
- `/ws/...` and `/api/metrics/ws` (WebSockets)
- `/metrics` (Prometheus)

nginx keeps proxied connections open for up to an hour so live views are not cut off. If you put the console behind an Ingress, raise its proxy read timeout too, for example with `nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"`.

`/health` is a console page, not a proxied path. To check the daemon, call it directly; see [Logs and debugging](/docs/logs-debugging/).

The `ebpf-daemon` Service uses client IP session affinity, so your browser always talks to the same daemon. Node-local views, such as a node's notifications, logs and health thresholds, therefore stay consistent between page loads.

The container's own liveness and readiness endpoint is `/healthz`.

## Console settings

| Helm value | Container variable | Description |
|---|---|---|
| set by the chart | `KERNELEYE_API_UPSTREAM` | `host:port` of the daemon Service that nginx forwards to |
| `ui.apiBase` | `KERNELEYE_API_BASE` | Empty: the browser calls the API through the console's own address. Set a URL only if you expose the daemon API separately. |
| `clusterName` | `KERNELEYE_CLUSTER_NAME` | Name shown in the console header |

## Running the console for development

See [Installing from source](/docs/install-from-source/#running-the-console-in-development-mode).
