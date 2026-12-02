---
title: REST API
description: Every HTTP and WebSocket endpoint of the KernelEye daemon, with parameters and example responses.
section: Reference
order: 1
---
The daemon serves its API on port 8080 of every node. Reach it through the `ebpf-daemon` Service, or through the console, which forwards `/api`, `/ws` and `/metrics`.

```bash
kubectl -n ebpf-telemetry port-forward svc/ebpf-daemon 8080:8080
```

## Conventions

- **No authentication.** See [Security](/docs/security/).
- **CORS.** Every response allows any origin. `OPTIONS` requests return `200`.
- **JSON.** Request and response bodies are JSON unless noted. Errors are usually plain text with a `4xx` or `5xx` status; the pod action endpoints return a JSON body with `success: false` and status `400`.
- **Which node answers.** Endpoints marked *node* answer for the node of the daemon that receives the request. Endpoints marked *cluster* answer for the whole cluster. The Service uses client IP session affinity, so repeated calls from one client reach the same daemon. To query a particular node, port-forward to its daemon pod.
- **Units.** Field names carry the unit: `_ns` nanoseconds, `_us` microseconds.
- **Examples** below show the structure of each response. Values are illustrative.

## Health

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Liveness. Returns `OK` as plain text. |
| `GET` | `/ready` | Readiness. Returns `Ready` as plain text. |
| `GET` | `/whoami` | Returns a one-line text greeting with the daemon's host name (or `SERVICE_NAME`). |

## Metrics

### `GET /api/metrics`

*Node.* Metrics from every collector on this node.

| Query parameter | Values |
|---|---|
| `type` | Optional. `dns_latency`, `rtt`, `tcp_metrics`, `sched_latency`, `disk_io`, `node_system`, `nat_metadata`, `service_health`, `packet_distribution` |
| `level` | Optional. `node`, `pod` or `container` |

```json
{
  "timestamp": "2026-12-02T10:15:00Z",
  "node_name": "worker-1",
  "node_ip": "172.18.0.3",
  "health": { "node_name": "worker-1", "status": "healthy", "healthy": true, "health_score": 100, "total_pods": 12, "healthy_pods": 12, "unhealthy_pods": 0, "unknown_pods": 0, "pods": [] },
  "node": {
    "dns_latency": { "total_events": 1840, "total_latency_ns": 2803420000, "avg_latency_ns": 1523597.8, "min_latency_ns": 210000, "max_latency_ns": 48210000, "last_latency_ns": 1320000 },
    "rtt": { "total_events": 912, "total_rtt_ns": 401280000, "avg_rtt_ns": 440000, "min_rtt_ns": 61000, "max_rtt_ns": 9800000, "last_rtt_ns": 380000 },
    "node_system": { "cpu_usage_percent": 23.4, "memory_total_mb": 15948, "memory_used_mb": 6120, "memory_free_mb": 9828, "memory_usage_percent": 38.4, "load_avg_1min": 0.82, "load_avg_5min": 0.74, "load_avg_15min": 0.61 }
  },
  "pods": {
    "shop/checkout-7d9f8c-x2k4q": {
      "dns_latency": { "total_events": 120, "total_latency_ns": 182400000, "avg_latency_ns": 1520000, "min_latency_ns": 300000, "max_latency_ns": 9100000, "last_latency_ns": 1100000 }
    }
  },
  "containers": {
    "shop/checkout-7d9f8c-x2k4q/app": {
      "dns_latency": { "container_name": "app", "container_id": "3f9c…", "pod_name": "checkout-7d9f8c-x2k4q", "namespace": "shop", "total_events": 120, "avg_latency_us": 1520 }
    }
  }
}
```

See [Metrics](/docs/metrics/) for every field.

### `GET /api/metrics/ws` (WebSocket)

*Cluster.* A live stream of every node's metrics, in the same shape as `/api/metrics`.

| Query parameter | Values |
|---|---|
| `node` | Optional. A node name, or `all` (default). |

On connect, the server sends a snapshot. After that it sends one update per node every 5 seconds.

```json
{ "type": "snapshot", "nodes": { "worker-1": { "timestamp": "…", "node_name": "worker-1", "node": {}, "pods": {}, "containers": {} } } }
```

```json
{ "type": "node_update", "node": "worker-2", "metrics": { "timestamp": "…", "node_name": "worker-2", "node": {}, "pods": {}, "containers": {} } }
```

To change the filter, send `{"action": "subscribe", "node": "worker-2"}`. The server replies with a new snapshot.

### `GET /metrics`

*Node.* Prometheus text format: `ebpf_dns_events_total`, `ebpf_dns_latency_ns`, `ebpf_rtt_events_total`, `ebpf_rtt_ns`. See [Metrics](/docs/metrics/#prometheus).

### `GET /metrics/json`

*Node.* DNS and connect-latency summary in microseconds.

```json
{
  "timestamp": "2026-12-02T10:15:00Z",
  "dns": {
    "total_events": 1840, "avg_latency_us": 1523.6, "last_latency_us": 1320, "max_latency_us": 48210, "min_latency_us": 210,
    "pods": { "shop/checkout-7d9f8c-x2k4q": { "total_events": 120, "avg_latency_us": 1520, "last_latency_us": 1100, "max_latency_us": 9100, "min_latency_us": 300 } }
  },
  "rtt": {
    "total_events": 912, "avg_rtt_us": 440, "last_rtt_us": 380, "max_rtt_us": 9800, "min_rtt_us": 61,
    "pods": { "shop/checkout-7d9f8c-x2k4q": { "total_events": 40, "avg_latency_us": 420, "last_latency_us": 390, "max_latency_us": 1200, "min_latency_us": 90 } }
  }
}
```

### `GET /api/dns/pods`

*Node.* Per-pod DNS latency in microseconds.

```json
{ "pods": { "shop/checkout-7d9f8c-x2k4q": { "namespace": "shop", "pod_name": "checkout-7d9f8c-x2k4q", "total_events": 120, "avg_latency_us": 1520, "last_latency_us": 1100, "max_latency_us": 9100, "min_latency_us": 300 } } }
```

### `GET /api/dns/pods/all`

*Cluster.* The same, gathered from every daemon (4-second timeout per peer). Entries from peers add `node_ip`; an entry reported by more than one node is marked `conflict: true`.

```json
{
  "pods": { "shop/checkout-7d9f8c-x2k4q": { "namespace": "shop", "pod_name": "checkout-7d9f8c-x2k4q", "total_events": 120, "avg_latency_us": 1520, "node_ip": "172.18.0.4" } },
  "peers_attempted": 2,
  "peers_responded": 2,
  "peer_errors": [],
  "aggregated_at_utc": "2026-12-02T10:15:00Z"
}
```

### `GET /api/rtt/pods`

*Node.* Per-pod TCP connect latency in microseconds.

```json
{ "pods": { "shop/checkout-7d9f8c-x2k4q": { "namespace": "shop", "pod_name": "checkout-7d9f8c-x2k4q", "total_events": 40, "avg_rtt_us": 420, "last_rtt_us": 390, "max_rtt_us": 1200, "min_rtt_us": 90 } } }
```

### Scheduling latency

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/sched/metrics` | *Node.* `node_metrics`, `pod_metrics`, `container_metrics` and `recent_records`. Query `limit` sets the number of records (default 50). |
| `GET` | `/api/sched/pods` | *Node.* Map of `namespace/pod` to pod metrics. |
| `GET` | `/api/sched/containers` | *Node.* Map of `namespace/pod/container` to container metrics. |
| `GET` | `/api/sched/records` | *Node.* Most recent individual measurements. Query `limit` (default 100). |

```json
{
  "node_metrics": { "total_events": 52011, "avg_runqueue_latency_us": 38.2, "max_runqueue_latency_us": 14210, "min_runqueue_latency_us": 1, "p50_runqueue_latency_us": 12, "p95_runqueue_latency_us": 140, "p99_runqueue_latency_us": 910, "avg_cpu_time_us": 520.4, "cpu_starvation_count": 3, "last_update": "2026-12-02T10:15:00Z" },
  "pod_metrics": { "shop/checkout-7d9f8c-x2k4q": { "pod_key": "shop/checkout-7d9f8c-x2k4q", "pod_name": "checkout-7d9f8c-x2k4q", "namespace": "shop", "event_count": 811, "avg_runqueue_latency_us": 41.0, "max_runqueue_latency_us": 2210, "avg_cpu_time_us": 380.2, "cpu_starvation_count": 0, "last_seen": "2026-12-02T10:14:59Z" } },
  "container_metrics": {},
  "recent_records": [
    { "Timestamp": "2026-12-02T10:14:59Z", "PodKey": "shop/checkout-7d9f8c-x2k4q", "PodName": "checkout-7d9f8c-x2k4q", "Namespace": "shop", "Pid": 48211, "Comm": "node", "CPU": 2, "RunqueueLatencyUs": 18, "CPUTimeUs": 240 }
  ]
}
```

Records use capitalised field names, as shown.

### Disk I/O

| Method | Path | Response |
|---|---|---|
| `GET` | `/api/disk/metrics` | *Node.* `{ "timestamp", "metrics" }` with node totals |
| `GET` | `/api/disk/pods` | *Node.* `{ "timestamp", "pod_metrics" }` |
| `GET` | `/api/disk/containers` | *Node.* `{ "timestamp", "container_metrics" }` |
| `GET` | `/api/disk/all` | *Node.* `{ "timestamp", "node_metrics", "pod_metrics", "container_metrics" }` |

Each metrics object has `total_reads`, `avg_read_latency_ns`, `max_read_latency_ns`, `total_read_bytes`, `total_writes`, `avg_write_latency_ns`, `max_write_latency_ns`, `total_write_bytes`, `total_opens`, `total_closes`, `current_queue_depth`, `max_queue_depth`, `avg_queue_depth`, `total_io_operations`, `total_io_bytes`, `avg_io_latency_ns` and, when available, `recent_events`.

### Health thresholds: `/api/metrics-config`

| Method | Description |
|---|---|
| `GET` | Current thresholds and penalties |
| `POST` or `PUT` | Replace them. Send every field. Thresholds must be zero or more, penalties more than zero, or `400`. |

```json
{
  "dns_latency_threshold": 20, "dns_latency_penalty": 20,
  "tcp_retrans_threshold": 50, "tcp_retrans_penalty": 20,
  "packet_loss_threshold": 20, "packet_loss_penalty": 20,
  "rtt_threshold": 200, "rtt_penalty": 20,
  "restart_count_threshold": 5, "restart_count_penalty": 30
}
```

A successful update returns `{"status": "success", "message": "Metrics configuration updated successfully"}`. Settings are held in memory by the answering daemon only. See [Health monitoring](/docs/health-monitoring/#tunable-thresholds).

## Cluster

### `GET /api/cluster/topology`

*Cluster.* Nodes with their pods, and services with their pods.

```json
{
  "nodes": [
    { "name": "worker-1", "ip": "172.18.0.3", "status": "Ready", "role": "worker", "kernel_version": "6.8.0-45-generic", "os_image": "Ubuntu 24.04.1 LTS",
      "pods": [ { "name": "checkout-7d9f8c-x2k4q", "namespace": "shop", "ip": "10.244.1.12", "status": "Running", "service": "checkout", "labels": { "app": "checkout" } } ] }
  ],
  "services": [
    { "name": "checkout", "namespace": "shop", "cluster_ip": "10.96.41.7", "type": "ClusterIP", "pods": [] }
  ]
}
```

### `GET /api/cluster/services`

*Cluster.* `{ "services": [ ... ] }` with the same service objects as above.

### `GET /api/cluster/summary`

*Cluster.* A snapshot used by the routing page. Query `namespace` limits pods and services to one namespace.

```json
{
  "cluster": { "context": "in-cluster", "clusterInfo": "" },
  "nodes": [ { "name": "worker-1", "labels": {}, "internalIP": "172.18.0.3", "roles": ["worker"], "kubeletVersion": "v1.30.0" } ],
  "namespaces": ["default", "shop"],
  "pods": [ { "namespace": "shop", "name": "checkout-7d9f8c-x2k4q", "node": "worker-1", "podIP": "10.244.1.12", "phase": "Running", "labels": {}, "containers": [ { "name": "app", "ports": [ { "name": "http", "containerPort": 8080, "protocol": "TCP" } ] } ] } ],
  "services": [ { "namespace": "shop", "name": "checkout", "type": "ClusterIP", "clusterIP": "10.96.41.7", "selector": { "app": "checkout" },
    "ports": [ { "name": "http", "port": 80, "targetPort": "8080", "protocol": "TCP" } ],
    "endpoints": [ { "address": "10.244.1.12", "ports": [], "targetRef": { "kind": "Pod", "name": "checkout-7d9f8c-x2k4q", "namespace": "shop" }, "conditions": { "ready": true } } ] } ]
}
```

### `GET /api/cluster/node-health`

*Cluster.* Every node's health and the active alerts.

```json
{
  "timestamp": "2026-12-02T10:15:00Z",
  "nodes": {
    "worker-1": {
      "timestamp": "2026-12-02T10:14:58Z", "node_name": "worker-1", "node_ip": "172.18.0.3",
      "status": "healthy", "healthy": true, "health_score": 100,
      "total_pods": 12, "healthy_pods": 12, "unhealthy_pods": 0, "unknown_pods": 0,
      "pods": [ { "name": "checkout-7d9f8c-x2k4q", "namespace": "shop", "node": "worker-1", "phase": "Running", "ready": true, "restart_count": 0, "healthy": true, "health_score": 100 } ]
    }
  },
  "alerts": [
    { "timestamp": "2026-12-02T10:12:03Z", "severity": "warning", "source": "pod", "node_name": "worker-2", "pod_name": "cart-5c8d7-pq9xz", "namespace": "shop", "message": "Pod shop/cart-5c8d7-pq9xz has high restart count: 5" }
  ]
}
```

### `GET` or `POST /api/test-alert`

Raises a test alert. Query `severity` is `critical`, `warning` (default) or `info`; `node` defaults to the answering daemon's node.

```json
{ "status": "success", "alert": { "timestamp": "…", "severity": "warning", "source": "test", "node_name": "worker-1", "pod_name": "test-pod", "namespace": "default", "message": "Test alert generated at …", "details": { "test": true, "type": "manual" } } }
```

## Connections

| Method | Path | Parameters | Description |
|---|---|---|---|
| `GET` | `/api/connections/topology` | `filter`: `established` (default), `pod-to-pod` or `all` | *Node.* Tracked TCP connections and statistics |
| `GET` | `/api/connections/pod` | `namespace`, `pod` (both required) | *Node.* Connections of one pod |

```json
{
  "timestamp": "2026-12-02T10:15:00Z",
  "connections": [
    { "source_ip": "10.244.1.12", "source_port": 41822, "source_pod": "shop/checkout-7d9f8c-x2k4q", "dest_ip": "10.244.1.20", "dest_port": 6379, "dest_pod": "shop/redis-0", "state": "ESTABLISHED", "last_srtt_us": 210, "last_min_rtt_us": 95, "cwnd": 10, "event_count": 42, "first_seen": "…", "last_seen": "…", "is_established": true }
  ],
  "stats": { "total_connections": 18, "established_connections": 11, "pod_to_pod_connections": 9 }
}
```

`/api/connections/pod` returns `{ "timestamp", "namespace", "pod", "connections" }`. Both return `503` if the connection tracker is not available.

## Pods

### `GET /api/pod/details`

*Node.* Every pod on this node with its containers, resources and metrics, plus cluster totals.

```json
{
  "timestamp": "2026-12-02T10:15:00Z",
  "cluster_metrics": { "total_nodes": 3, "total_pods": 41, "total_containers": 52, "total_namespaces": 6, "pods_per_node": {}, "pods_by_namespace": {}, "node_capacity": {}, "node_allocatable": {} },
  "pods": {
    "shop/checkout-7d9f8c-x2k4q": {
      "namespace": "shop", "name": "checkout-7d9f8c-x2k4q", "node_name": "worker-1", "pod_ip": "10.244.1.12", "status": "Running", "created_at": "…",
      "labels": { "app": "checkout" },
      "containers": [ { "name": "app", "image": "shop/checkout:1.4.2", "ready": true, "restart_count": 0, "state": "running", "resources": {} } ],
      "total_cpu_requested": "250m", "total_memory_requested": "256Mi",
      "metrics": {}
    }
  }
}
```

### `GET /api/pod/logs`

| Query parameter | Description |
|---|---|
| `namespace` | Required |
| `pod` | Required |
| `lines` | Lines from the end of the log. Default 100. |

```json
{ "success": true, "logs": "…", "pod": "checkout-7d9f8c-x2k4q", "namespace": "shop" }
```

Missing parameters return `400`.

### `POST /api/pod/action`

| Field | Description |
|---|---|
| `action` | `restart`, `scale`, `isolate`, `health` or `logs` |
| `namespace` | Required |
| `pod_name` | Required |
| `replicas` | For `scale`: the new replica count of the owning Deployment |

```json
{ "success": true, "message": "Pod shop/checkout-7d9f8c-x2k4q is being restarted" }
```

`restart` deletes the pod and needs pod `delete` permission. `logs` returns the last 50 lines in `data`. `isolate` is not implemented yet and does not create a NetworkPolicy. An unknown action, missing fields or an uninitialised Kubernetes client return `400` with `success: false`. See [Topology](/docs/topology/#pod-actions-api).

### `POST /api/pod/ebpf-action` (preview)

> Preview only. The response describes the action, but nothing is changed in the kernel or the cluster.

| Field | Description |
|---|---|
| `action` | `traffic_control`, `connection_reset`, `priority_boost`, `drain_connections`, `block_traffic` or `trace_enable` |
| `namespace`, `pod_name` | Required |
| `pod_ip` | Optional. Looked up when omitted. |
| `bandwidth_limit_mbps` | For `traffic_control` |
| `priority` | For `priority_boost`: `high`, `medium` or `low` |
| `target_ips` | For `connection_reset` and `block_traffic` |
| `duration_seconds` | How long to apply. `drain_connections` defaults to 30. |

Response fields: `success`, `message`, `action`, `applied_at`, `details`, `explanation`, `error`.

## Scaling

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/scaling/rules` | All rules. Query `node` (name or IP) keeps only rules whose Deployment has pods on that node. |
| `POST` | `/api/scaling/rules` | Create a rule. `namespace`, `deployment` and `metric` are required. Returns the stored rule. |
| `PUT` | `/api/scaling/rules/{id}` | Update the fields you send. Returns the updated rule. |
| `DELETE` | `/api/scaling/rules/{id}` | Delete. Returns `204`, or `404` if not found. |
| `POST` | `/api/scaling/rules/{id}/toggle` | Flip `enabled`. Returns the updated rule. |
| `GET` | `/api/scaling/deployments` | Deployments and replica counts. Queries `namespace` and `node` filter. |
| `GET` | `/api/scaling/namespaces` | Namespace names, sorted. Query `node` returns only namespaces with pods on that node. |
| `GET` | `/api/scaling/metrics/latest` | The current value of every scaling metric for every Deployment, as the controller sees it. Query `node` filters. |
| `GET` | `/api/scaling/pods` | Placement of a Deployment's pods. Queries `namespace` and `deployment` are required. |

`{id}` is the rule's MongoDB ObjectID (`_id`); an invalid one returns `400`. See [Autoscaling](/docs/autoscaling/) for rule fields.

```json
[
  {
    "_id": "674d6f0e2b1c9a0012ab34cd",
    "namespace": "shop", "deployment": "checkout", "metric": "rtt", "operator": ">", "threshold": 20000000,
    "enabled": true, "minReplicas": 2, "maxReplicas": 8, "step": 1, "action": "scale_up", "useCustomScheduler": true,
    "lastAction": "scale_up", "lastActionAt": "2026-12-02T10:11:40Z", "lastValue": 24311000, "lastFrom": 2, "lastTo": 3
  }
]
```

`GET /api/scaling/deployments`:

```json
[ { "namespace": "shop", "name": "checkout", "replicas": 3, "availableReplicas": 3 } ]
```

`GET /api/scaling/metrics/latest`:

```json
[ { "namespace": "shop", "deployment": "checkout", "metric": "rtt", "value": 24311000, "timestamp": "2026-12-02T10:15:00Z" } ]
```

`GET /api/scaling/pods?namespace=shop&deployment=checkout`:

```json
{
  "namespace": "shop",
  "deployment": "checkout",
  "pods": [ { "name": "checkout-7d9f8c-x2k4q", "node": "worker-1", "phase": "Running", "ready": true, "startTime": "2026-12-02T09:02:11Z", "ageSeconds": 4369 } ],
  "nodeCounts": { "worker-1": 2, "worker-2": 1 }
}
```

## Routing

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/policies` | All policies |
| `POST` | `/api/policies` | Create a policy. Returns `201` with the policy, or `400` listing missing or invalid fields. |
| `GET` | `/api/policies/{name}` | One policy with status and history. `404` if not found. |
| `PUT` | `/api/policies/{name}` | Update the fields you send. Returns the updated policy. |
| `DELETE` | `/api/policies/{name}` | Remove any active redirect, then delete. Returns `{"deleted": true}`. |
| `POST` | `/api/policies/{name}/evaluate` | Measure, and apply the redirect if the threshold is crossed |
| `POST` | `/api/policies/{name}/expire` | Remove the active redirect. Returns `{"message": "Expired (LRP deleted)"}`. |

The routing endpoints return `503` if MongoDB or the routing engine is not available. Fields can be sent nested (`frontend.service`) or flat (`frontend_service`). See [Traffic routing](/docs/traffic-routing/#policy-fields) for every field and an evaluation response.

```json
{
  "id": "674d70a12b1c9a0012ab34d0",
  "policy_name": "redirect-service-a-to-c",
  "namespace": "test-services",
  "scope": "local",
  "frontend": { "service": "service-a", "port": 5000 },
  "telemetry": { "metric": "dns_us", "violation_threshold": 1000, "monitor_pod_contains": "service-a" },
  "action": { "type": "redirect", "backend_selector": "app=service-c", "backend_port": 5003, "protocol": "TCP", "ttl_seconds": 300, "strategy": "best_pod", "backend_candidates_selector": "app=service-c", "winner_label": "redirect-winner=yes" },
  "status": { "last_evaluated_at": "…", "last_applied_at": "…", "last_decision": "APPLIED", "last_lrp_name": "redirect-service-a-to-c", "last_avg_value": 1840.22, "last_violation": true, "last_target": "service-c-6d5f7b9c4-8kq2m" },
  "history": [ { "ts": "…", "event": "APPLIED", "message": "LocalRedirectPolicy applied", "data": { "target_backend": "service-c-6d5f7b9c4-8kq2m", "metric": "dns_latency", "avg_value": 1840.22 } } ],
  "createdAt": "…",
  "updatedAt": "…"
}
```

### `GET /api/probe/{service}`

Makes an HTTP request from the daemon to a service and returns its status and body. Useful to check where traffic goes during a redirect.

| Query parameter | Default |
|---|---|
| `port` | `5000` |
| `namespace` | `default` |
| `path` | `/whoami` |
| `host` | `{service}.{namespace}.svc.cluster.local` |

### Connect-time redirect

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/dnat/status` | *Node.* `{ "loaded", "load_error", "attached", "attach_error", "attach_path", "map_available" }` |
| `GET` | `/api/dnat/entries` | *Node.* `{ "node", "entries": [ { "service_ip", "service_port", "target_ip", "target_port" } ] }`. `503` if the map is not available. |

## Extensions

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/extensions` | `{ "extensions": [ { "name", "label", "description", "inputs", "summary_keys" } ] }` |
| `GET` | `/api/extensions/{name}/ui` | The extension's raw `ui.json` |
| `GET` | `/api/extensions/notification/config` | Saved notification settings. `webhooks` and `thresholds` are always arrays. |
| `POST`, `PUT` | `/api/extensions/notification/config` | Save settings. Returns `{"status": "ok"}`. |
| `POST` | `/api/extensions/notification/trigger` | Check thresholds now and send alerts, without the cooldown |
| `POST` | `/api/extensions/notification/test` | Send a test message to every destination |

`config`, `trigger` and `test` return `404` for extensions other than `notification`. See [Notifications](/docs/notifications/).

## Coordination

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/comm/broadcast` | Send a message to every peer. Returns `OK`. |
| `POST` | `/api/comm/unicast` | Send to exactly one node in `targets` or `target_nodes`. `400` otherwise. |
| `POST` | `/api/comm/multicast` | Send to one or more nodes. `400` if none is valid. |
| `GET` | `/api/comm/stats` | *Node.* Message counts by mode, peer count and peer IPs |
| `GET` | `/api/comm/logs` | Message log. Query `limit` (at most 200) and `scope` (`cluster` gathers every node's log). |
| `GET` | `/api/comm/health` | `{ "status": "healthy", "node", "ip" }` |
| `POST` | `/receive` | Used by peers to deliver messages |

`/broadcast`, `/unicast`, `/multicast`, `/stats` and `/logs` are aliases of the `/api/comm/...` paths. A message needs `event`. See [Multi-node coordination](/docs/multi-node-coordination/#messages) for the message format.

`GET /api/comm/stats`:

```json
{ "broadcast": 1442, "unicast": 3, "multicast": 1, "received": 2890, "total": 4336, "last_update": "2026-12-02 10:15:00", "node": "worker-1", "node_ip": "172.18.0.3", "peer_count": 3, "peers": ["172.18.0.2", "172.18.0.3", "172.18.0.4"] }
```

## Console WebSockets

`/ws/metrics`, `/ws/topology`, `/ws/pod-details` and `/ws/node-health` all join the same stream and receive every message type. Each message is `{ "type": "...", "data": ... }`.

| `type` | Sent | `data` |
|---|---|---|
| `metrics` | every 2 s | Same as `GET /api/metrics` |
| `topology` | every 2 s | Same as `GET /api/cluster/topology` |
| `pod_details` | every 2 s | Same as `GET /api/pod/details` |
| `node_health` | every 2 s | Same as `GET /api/cluster/node-health` |
| `node_health_alert` | when raised | One alert |

Messages are only sent while at least one client is connected. The server pings every 54 seconds.
