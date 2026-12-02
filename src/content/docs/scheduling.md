---
title: Scheduling
description: The KernelEye scheduler places each new pod on the node with the best live network and disk metrics.
section: Features
order: 4
---
The KernelEye scheduler is a secondary Kubernetes scheduler. It scores every eligible node on its live DNS latency, connect latency, TCP retransmissions and disk latency, and binds each new pod to the node performing best at that moment.

It runs alongside the default scheduler. Only pods that ask for it use it.

## Use the scheduler

Set `schedulerName` in the pod template of each workload that should use it:

```yaml
spec:
  template:
    spec:
      schedulerName: kerneleye-scheduler
```

Pods without this field keep using the default Kubernetes scheduler. A [scaling rule](/docs/autoscaling/#scaling-with-the-kerneleye-scheduler) with `useCustomScheduler: true` can also set it for you.

The scheduler is installed by default. Turn it off with `scheduler.enabled=false`.

## How a pod is placed

The scheduler watches for pods that use its name, are `Pending` and have no node yet. For each one:

### 1. Filter

A node is eligible if it:

- is not cordoned (`spec.unschedulable` is false),
- has the `Ready` condition,
- does not have `DiskPressure`, `MemoryPressure` or `PIDPressure` (each check can be turned off with `scheduler.filterDiskPressure`, `scheduler.filterMemoryPressure` and `scheduler.filterPidPressure`).

If any eligible node reports itself healthy, with health data newer than `scheduler.metricsStaleAfter`, only healthy nodes are considered. Otherwise all eligible nodes are.

### 2. Score

Each node gets a base score from 0 to 100. For every metric, the node's value is normalised against the other nodes: the best node gets 100 and the worst gets 0. Lower values are better. The base score is the weighted sum:

| Metric (node average) | Weight |
|---|---|
| DNS latency (`dns_latency.avg_latency_ns`) | 30% |
| TCP connect latency (`rtt.avg_rtt_ns`) | 30% |
| TCP retransmissions (`tcp_metrics.retransmissions`) | 20% |
| Disk read latency (`disk_io.avg_read_latency_ns`) | 10% |
| Disk write latency (`disk_io.avg_write_latency_ns`) | 10% |

A node whose metrics are missing, incomplete or older than `scheduler.metricsStaleAfter` (default `10s`) gets `scheduler.unknownScore` (default `50`) as its base score instead.

Two penalties keep pods from piling onto one node:

| Penalty | Amount |
|---|---|
| Pods already on the node (not `Succeeded` or `Failed`) | 0.35 per pod, at most 12 |
| Pods this scheduler is binding to the node right now | 5 per pod, at most 15 |

Final score = base score minus penalties, kept between 0 and 100.

### 3. Bind

The pod is bound to the highest-scoring node. Ties go to the node whose name sorts first. Each decision is logged:

```text
[Scheduler] Bound pod shop/checkout-7d9f8c-x2k4q to node worker-2 (score=81.40 base=84.20 metrics=true health=true status=healthy healthy_subset=true)
```

## Where the metrics come from

The scheduler opens a WebSocket to the daemon's metrics stream (`/api/metrics/ws`) for each node and keeps the latest node metrics and health in memory. Because daemons share metrics with each other, one daemon can serve every node's data. If the connection drops, the scheduler reconnects with backoff.

An init container waits for the daemon's `/ready` endpoint before the scheduler starts.

## Configuration

| Helm value | Environment variable | Default | Description |
|---|---|---|---|
| `scheduler.name` | `SCHEDULER_NAME` | `kerneleye-scheduler` | Name pods select |
| `scheduler.metricsStaleAfter` | `METRICS_STALE_AFTER` | `10s` | Age after which node metrics count as unknown |
| `scheduler.unknownScore` | `UNKNOWN_SCORE` | `50` | Base score for nodes without fresh metrics (0 to 100) |
| `scheduler.filterDiskPressure` | `FILTER_DISK_PRESSURE` | `true` | Skip nodes under disk pressure |
| `scheduler.filterMemoryPressure` | `FILTER_MEMORY_PRESSURE` | `true` | Skip nodes under memory pressure |
| `scheduler.filterPidPressure` | `FILTER_PID_PRESSURE` | `true` | Skip nodes under PID pressure |
| set by the chart | `METRICS_WS_URL` | `ws://ebpf-daemon.ebpf-telemetry.svc.cluster.local:8080/api/metrics/ws` | Daemon metrics stream |
| `scheduler.extraEnv` | `SCHEDULER_WORKERS` | `2` | Pods scheduled in parallel |

## Limits

The KernelEye scheduler is deliberately simple. It does **not** evaluate:

- node selectors, node affinity or pod affinity and anti-affinity,
- taints and tolerations,
- resource requests against node capacity.

Use it for workloads that can run on any Ready node, or keep those constraints on the default scheduler. If a pod does not fit on the chosen node, the kubelet can reject it.

The node metrics it uses are averages since each daemon started, so they reflect a node's longer-term behaviour more than its last few seconds.

## Check placement

```bash
curl "http://localhost:8080/api/scaling/pods?namespace=shop&deployment=checkout"
```

The response lists each pod with its node, phase and readiness, plus a count of pods per node. The console's **Scaling** page shows the same placement.
