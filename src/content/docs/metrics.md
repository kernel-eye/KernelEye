---
title: Metrics
description: The metric types KernelEye collects, their fields and units, and how to read them from the API, the console and Prometheus.
section: Features
order: 1
---
KernelEye collects metrics on every node as soon as the daemon starts. There is nothing to configure and nothing to change in your workloads.

## Metric types

Each metric type is produced by one collector. The type name is the key you use in `GET /api/metrics?type=<type>` and the key that appears in responses.

| Type | Levels | What it measures | Source |
|---|---|---|---|
| `dns_latency` | node, pod, container | Time from a DNS query leaving a socket to the reply arriving at it | eBPF |
| `rtt` | node, pod | TCP connect latency: time from `connect()` to handshake completion | eBPF |
| `tcp_metrics` | node, pod, container | Smoothed RTT, minimum RTT, retransmissions, packet loss, bad handshakes, state transitions, congestion window | eBPF |
| `sched_latency` | node, pod, container | Run-queue delay: time from a task becoming runnable to getting a CPU; CPU time per run | eBPF |
| `disk_io` | node, pod, container | Read and write latency and bytes, opens and closes, block queue depth | eBPF |
| `node_system` | node | CPU usage, memory, load average | `/proc` |
| `nat_metadata` | node | Connection tracking entries and NAT translations | `/proc/net` |
| `service_health` | node | Services and the health of their endpoints | Kubernetes API |
| `packet_distribution` | node, pod | Registered but not fed in this release; reports zeros | — |

## Fields and units

Units are part of the field name: `_ns` is nanoseconds, `_us` is microseconds. Counters are lifetime totals since the daemon started; averages are total divided by count.

### `dns_latency`

| Field | Meaning |
|---|---|
| `total_events` | DNS replies measured |
| `total_latency_ns` | Sum of all latencies |
| `avg_latency_ns` | Average latency |
| `min_latency_ns`, `max_latency_ns` | Smallest and largest latency |
| `last_latency_ns` | Most recent latency |

Container entries add `container_name`, `container_id`, `pod_name`, `namespace` and `avg_latency_us`.

### `rtt`

| Field | Meaning |
|---|---|
| `total_events` | Connections measured |
| `total_rtt_ns`, `avg_rtt_ns`, `min_rtt_ns`, `max_rtt_ns`, `last_rtt_ns` | Connect latency statistics |

### `tcp_metrics`

| Field | Meaning |
|---|---|
| `total_events` | TCP events seen |
| `smoothed_rtt_us`, `avg_srtt_us`, `last_srtt_us` | Smoothed RTT as estimated by the kernel |
| `min_rtt_us`, `last_min_rtt_us` | Minimum RTT |
| `retransmissions` | Retransmitted segments |
| `packet_loss` | Times a connection entered loss recovery |
| `bad_handshakes` | Handshakes with a retransmitted SYN |
| `state_transitions` | TCP state changes |
| `last_cwnd` | Last congestion window |
| `recent_events` | Recent retransmission and loss events, with source and destination address, port and pod |

### `sched_latency`

| Field | Meaning |
|---|---|
| `total_events` (node) / `event_count` (pod, container) | Scheduling events measured |
| `avg_runqueue_latency_us`, `max_runqueue_latency_us` | Run-queue delay |
| `min_runqueue_latency_us`, `p50_runqueue_latency_us`, `p95_runqueue_latency_us`, `p99_runqueue_latency_us` | Node level only |
| `avg_cpu_time_us` | Average CPU time per run |
| `cpu_starvation_count` | Runs that waited more than 10 ms for a CPU |

Delays above 10 seconds are discarded as stale.

### `disk_io`

| Field | Meaning |
|---|---|
| `total_reads`, `total_read_bytes`, `avg_read_latency_ns`, `max_read_latency_ns` | Reads |
| `total_writes`, `total_write_bytes`, `avg_write_latency_ns`, `max_write_latency_ns` | Writes |
| `total_opens`, `total_closes` | File opens and closes |
| `current_queue_depth`, `max_queue_depth`, `avg_queue_depth` | Block device queue depth |
| `total_io_operations`, `total_io_bytes`, `avg_io_latency_ns` | All operations |

### `node_system`

`cpu_usage_percent`, `memory_total_mb`, `memory_used_mb`, `memory_free_mb`, `memory_usage_percent`, `load_avg_1min`, `load_avg_5min`, `load_avg_15min`.

### `nat_metadata`

`total_connections`, `active_connections`, `connections_by_pod`, `snat_translations`, `dnat_translations`, `translation_errors`.

### `service_health`

`total_services`, `healthy_services`, `unhealthy_services`, and `service_details` per service with its name, namespace, cluster IP, type and status (`healthy`, `degraded` or `unhealthy`).

## Reading metrics

### From the API

```bash
# Everything this node knows, at every level
curl http://localhost:8080/api/metrics

# One type
curl "http://localhost:8080/api/metrics?type=tcp_metrics"

# One level: node, pod or container
curl "http://localhost:8080/api/metrics?level=pod"
```

`/api/metrics` answers for the node of the daemon that receives the request. For every node at once, use the metrics WebSocket at `/api/metrics/ws`, which sends a snapshot of all nodes and then an update per node every 5 seconds. Dedicated endpoints exist for scheduling latency (`/api/sched/...`) and disk I/O (`/api/disk/...`). See [REST API](/docs/rest-api/).

### From the console

The **Dashboard** shows node, pod and container metrics live, with DNS, network, TCP, CPU scheduling and disk I/O panels. See [Web console](/docs/web-console/).

### Prometheus

`GET /metrics` returns DNS and connect-latency metrics in the Prometheus text format. Other metric types are available from the JSON API only.

| Metric | Type | Labels |
|---|---|---|
| `ebpf_dns_events_total` | counter | none |
| `ebpf_dns_latency_ns` | gauge | `stat` (`avg`, `last`, `max`, `min`); per pod also `pod` (`namespace/pod`) |
| `ebpf_rtt_events_total` | counter | none |
| `ebpf_rtt_ns` | gauge | `stat`; per pod also `pod` |

```text
ebpf_dns_latency_ns{stat="avg"} 1523400.00
ebpf_dns_latency_ns{pod="shop/checkout-7d9f8c-x2k4q",stat="max"} 4210000
```

Each daemon reports its own node. The daemon pods carry `prometheus.io/scrape: "true"`, `prometheus.io/port: "8080"` and `prometheus.io/path: "/metrics"`, so an annotation-based scrape configuration collects every node.

## Where metrics are used

| Feature | Metrics used |
|---|---|
| [Autoscaling](/docs/autoscaling/) | `dns_latency`, `rtt`, `tcp_metrics.retransmissions`, disk read and write latency |
| [Scheduling](/docs/scheduling/) | Per-node DNS latency, RTT, retransmissions, disk read and write latency |
| [Traffic routing](/docs/traffic-routing/) | `dns_latency`, `rtt`, `sched_latency` per pod; `disk_io` per node |
| [Health monitoring](/docs/health-monitoring/) | TCP retransmissions and loss, DNS, RTT, scheduling and disk latency, node CPU and memory |
| [Notifications](/docs/notifications/) | `dns_latency`, `rtt`, `node_system`, `sched_latency`, `disk_io` |
