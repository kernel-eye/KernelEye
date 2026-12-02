---
title: Environment variables
description: Every environment variable read by the KernelEye daemon, scheduler and console, with defaults and what sets them.
section: Reference
order: 2
---
The Helm chart sets most of these for you. Add others with `daemon.extraEnv` or `scheduler.extraEnv`:

```yaml
daemon:
  extraEnv:
    - name: TTL_SWEEP_MS
      value: "5000"
```

When you run the daemon or scheduler outside Kubernetes, they also read a `.env` file from the working directory and its parent. Variables already set in the environment win.

## Daemon

### Identity

| Variable | Set by chart | Default | Description |
|---|---|---|---|
| `NODE_NAME` | yes, from `spec.nodeName` | `unknown` | Node this daemon reports for. Used for attribution, peers, health and routing. |
| `NODE_IP` | yes, from `status.hostIP` | discovered from peers | This node's IP, used in peer messages |
| `POD_NAME` | yes | — | Daemon pod name, used to find the node IP if `NODE_NAME` is missing |
| `POD_NAMESPACE` | yes | `ebpf-telemetry` for redirect sync | Namespace KernelEye runs in. Holds the `ebpf-dnat-redirects` ConfigMap, and its pods are left out of the pod list in `/api/metrics`. |
| `SERVICE_NAME` | no | host name | Name returned by `/whoami` |
| `KUBECONFIG` | no | in-cluster config, then `~/.kube/config` | Kubernetes credentials when running outside a cluster |

### eBPF and logging

| Variable | Set by chart | Default | Description |
|---|---|---|---|
| `EBPF_CGROUP_PATH` | yes, `/host/sys/fs/cgroup` | `/sys/fs/cgroup/kubepods.slice` if it exists, else `/sys/fs/cgroup` | cgroup path the connect-time redirect program attaches to |
| `KERNELEYE_VERBOSE_LOGS` | yes, from `daemon.verboseLogs` | `false` | `true`, `1`, `yes` or `on` logs every event and full peer messages |

### MongoDB

Each feature has its own variables so it can use a different database or collection. The chart points them all at the same MongoDB.

| Variable | Set by chart | Default | Used by |
|---|---|---|---|
| `MONGO_URI` | yes | `mongodb://mongo.mongo.svc.cluster.local:27017/kerneleye?replicaSet=rs0` | Scaling rules |
| `MONGO_DB` | yes, `mongo.database` | `kerneleye` | Scaling rules |
| `MONGO_COLLECTION` | yes, `scaling_rules` | `scaling_rules` | Scaling rules |
| `ROUTING_MONGO_URI` | yes | `MONGODB_URI`, then the default above | Routing policies |
| `ROUTING_MONGO_DB` | yes | `kerneleye` | Routing policies |
| `ROUTING_MONGO_COLLECTION` | yes, `routing_policies` | `routing_policies` | Routing policies |
| `EXTENSION_MONGO_URI` | yes | `MONGODB_URI`, then the default above | Notification settings |
| `EXTENSION_MONGO_DB` | yes | `kerneleye` | Notification settings |
| `EXTENSION_MONGO_COLLECTION` | no | `extension_notification_config` | Notification settings |
| `MONGODB_URI` | yes | — | Fallback for the routing and extension URIs; also used by the `wait-for-mongo` init container |

With `mongo.existingSecret.name`, the URI variables are read from that Secret.

### Features

| Variable | Set by chart | Default | Description |
|---|---|---|---|
| `TTL_SWEEP_MS` | no | `30000` | How often expired routing redirects are removed, in milliseconds. `0` turns the sweep off. |
| `SCALING_SCHEDULER_NAME` | no | `kerneleye-scheduler` | Scheduler name a scaling rule with `useCustomScheduler` writes into the Deployment. Set it if you change `scheduler.name`. |
| `PEERS` | no | `/etc/node-daemon/peers.txt` | Static peer list, used only when Kubernetes node discovery returns nothing. A comma-separated list of IPs, or the path of a file with one IP per line. |

## Scheduler

| Variable | Helm value | Default | Description |
|---|---|---|---|
| `SCHEDULER_NAME` | `scheduler.name` | `kerneleye-scheduler` | Pods with this `schedulerName` are handled |
| `METRICS_WS_URL` | set by the chart | `ws://ebpf-daemon.ebpf-telemetry.svc.cluster.local:8080/api/metrics/ws` | Daemon metrics stream |
| `METRICS_STALE_AFTER` | `scheduler.metricsStaleAfter` | `10s` | Go duration. Older metrics count as unknown. Must be positive. |
| `UNKNOWN_SCORE` | `scheduler.unknownScore` | `50` | Base score for nodes without fresh metrics, clamped to 0 to 100 |
| `FILTER_DISK_PRESSURE` | `scheduler.filterDiskPressure` | `true` | Skip nodes with `DiskPressure` |
| `FILTER_MEMORY_PRESSURE` | `scheduler.filterMemoryPressure` | `true` | Skip nodes with `MemoryPressure` |
| `FILTER_PID_PRESSURE` | `scheduler.filterPidPressure` | `true` | Skip nodes with `PIDPressure` |
| `SCHEDULER_WORKERS` | `scheduler.extraEnv` | `2` | Pods scheduled in parallel. At least 1. |
| `KUBECONFIG` | — | in-cluster config, then `~/.kube/config` | Kubernetes credentials when running outside a cluster |

Boolean variables accept `1`, `true`, `yes`, `on`, `0`, `false`, `no` and `off`. An invalid `SCHEDULER_WORKERS`, `METRICS_STALE_AFTER` or `UNKNOWN_SCORE` stops the scheduler with an error.

## Console

| Variable | Helm value | Default | Description |
|---|---|---|---|
| `KERNELEYE_API_UPSTREAM` | set by the chart | `ebpf-daemon:8080` | `host:port` nginx forwards `/api`, `/ws` and `/metrics` to |
| `KERNELEYE_API_BASE` | `ui.apiBase` | `""` | Empty: the browser calls the API through the console. Otherwise the API URL the browser uses. |
| `KERNELEYE_CLUSTER_NAME` | `clusterName` | `""` | Name shown in the console header |
