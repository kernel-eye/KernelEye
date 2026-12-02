---
title: Data pipeline
description: How a kernel event becomes a metric, a decision and an action, with the timing of each stage.
section: Concepts
order: 2
---
Every KernelEye feature runs on the same pipeline: instrument the kernel, collect and attribute events, decide, and act.

:::diagram data-pipeline

## 1. Instrument

When the daemon starts, it loads its eBPF programs and attaches them to kernel hooks: kprobes and kretprobes on networking and file-system functions, tracepoints in the scheduler and block layer, and a cgroup `connect4` hook. The kernel verifier checks each program before it runs.

The programs time events in nanoseconds inside the kernel. For example, the DNS program records when a query to port 53 leaves a socket and when the reply is queued to the same socket. Results are written to ring buffers. See [eBPF programs](/docs/ebpf-programs/).

## 2. Collect

A collector in the daemon reads each ring buffer as events arrive. For every event it:

1. Updates the node-level totals: event count, sum, minimum, maximum and last value.
2. Finds the pod and container the event belongs to, from the process ID or the source IP. See [Metric attribution](/docs/metric-attribution/).
3. Updates the pod-level and container-level totals.

Collectors keep lifetime counters in memory. Averages are computed as total divided by count when you read them. Some collectors poll instead of reading events: node CPU and memory come from `/proc`, and service health comes from the Kubernetes API.

Every 5 seconds each daemon publishes its full metrics snapshot to the other daemons (`METRIC_UPDATE`) and its node health (`NODE_HEALTH_UPDATE`). Each daemon therefore holds a cluster-wide view. See [Multi-node coordination](/docs/multi-node-coordination/).

## 3. Decide

Decision engines read the cluster-wide view.

- **Autoscaling** turns lifetime counters into a *current* value: the average over events seen since the previous reading. A pod with no new events for 20 seconds has no current value, so old incidents cannot trigger scaling. See [Autoscaling](/docs/autoscaling/).
- **Routing** averages the policy's metric over the monitored pods and compares it with the policy threshold. See [Traffic routing](/docs/traffic-routing/).
- **Scheduling** normalises each node's DNS latency, RTT, retransmissions and disk latency against the other nodes and scores them. See [Scheduling](/docs/scheduling/).
- **Health monitoring** scores each pod and node from its Kubernetes status and metrics. See [Health monitoring](/docs/health-monitoring/).
- **Notifications** compare metrics with the thresholds you configured. See [Notifications](/docs/notifications/).

## 4. Act

| Engine | Action |
|---|---|
| Autoscaling | Updates the Deployment's replica count, and optionally its `schedulerName` |
| Routing | Creates a `CiliumLocalRedirectPolicy`, or switches the Service selector to the chosen pod |
| Scheduling | Binds the pending pod to a node |
| Health monitoring | Raises alerts in the console |
| Notifications | Sends webhook messages and email |

Actions are visible in the console and in the daemon logs.

## Timing

| Stage | Interval or limit |
|---|---|
| Pod IP to pod name map refresh | every 5 s |
| Container lookup cache | 60 s per process; failed lookups retried after 10 s |
| Pod list cache for container lookups | refreshed every 30 s |
| Metrics shared with peers | every 5 s |
| Node health shared with peers | every 5 s |
| Peer list refresh | every 10 s |
| Console WebSocket updates (`/ws/*`) | every 2 s |
| Metrics WebSocket updates (`/api/metrics/ws`) | every 5 s per node |
| Scaling rule evaluation | every 5 s, and on rule changes |
| Scaling breach must last | 10 s |
| Scaling cooldown per rule | 30 s |
| Pod value counts as current | 20 s after its last new event |
| Automatic routing evaluation | every 5 s |
| Routing violation must last | 10 s |
| Routing cooldown per policy | 30 s |
| Routing TTL sweep | every 30 s (`TTL_SWEEP_MS`) |
| Notification threshold check | every 15 s by default, minimum 5 s |
| Notification cooldown per alert | 5 minutes |
| Scheduler treats metrics as stale after | 10 s (`scheduler.metricsStaleAfter`) |
