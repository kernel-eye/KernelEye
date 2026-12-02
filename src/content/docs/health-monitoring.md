---
title: Health monitoring
description: Node and pod health scores, the alerts KernelEye raises, and the thresholds you can tune.
section: Features
order: 8
---
Every daemon checks the health of its node and the pods on it every 5 seconds, shares the result with the other nodes, and raises alerts when something changes for the worse. The console's **Health** page shows the whole cluster.

## Healthy, unhealthy and scored

KernelEye reports two things for every pod and node:

- **Healthy** (`true` or `false`) follows Kubernetes. A pod is healthy when it is `Running` and `Ready`.
- **Health score** (0 to 100) adds KernelEye's metrics. It starts at 100 and loses points for each problem found. The reasons are listed in `health_reasons`.

Values in brackets apply at the lower level shown in brackets. The score is for alerts and information. It does not change whether Kubernetes treats a pod as ready.

### Pod score

| Condition | Points lost |
|---|---|
| Phase `Failed` | score is 0 |
| Phase `Pending` | 20 |
| Phase `Unknown` | 40 |
| `Running` but not `Ready` | 35 |
| Restarts at or above the restart threshold (half the threshold) | restart penalty (half) |
| TCP retransmissions at or above the threshold (one fifth of it) | retransmission penalty (half) |
| Packet loss at or above the threshold (one quarter of it) | packet loss penalty (half) |
| Bad TCP handshakes: 5 or more (any) | 15 (8) |
| Average DNS latency at or above 5 times the threshold (at or above the threshold) | DNS penalty (half) |
| Average RTT at or above the threshold (one quarter of it) | RTT penalty (half) |
| Average run-queue delay at or above 15 ms (5 ms) | 20 (10) |
| Waits for a CPU longer than 10 ms: 5 or more (any) | 15 (8) |
| Average disk I/O latency at or above 200 ms (50 ms) | 15 (8) |

### Node score

| Condition | Points lost |
|---|---|
| 3 or more pods, or 30% or more of pods, unhealthy (any unhealthy pod) | 40 (20) |
| Any pod in an unknown state | 8 |
| CPU usage at or above 92% (80%) | 25 (12) |
| Memory usage at or above 95% (85%) | 25 (12) |
| Node retransmissions at or above 100 | 15 |
| Node packet loss events at or above 20 | 15 |

Node scheduling latency is also taken into account.

A node's `status` is `unhealthy` when any pod is unhealthy, `degraded` when any pod is in an unknown state, and `healthy` otherwise.

## Tunable thresholds

The thresholds and penalties above can be changed from the **Health** page (**Configure metrics**) or the API.

| Field | Default | Unit |
|---|---|---|
| `dns_latency_threshold` | `20` | ms |
| `dns_latency_penalty` | `20` | points |
| `tcp_retrans_threshold` | `50` | retransmissions |
| `tcp_retrans_penalty` | `20` | points |
| `packet_loss_threshold` | `20` | loss events |
| `packet_loss_penalty` | `20` | points |
| `rtt_threshold` | `200` | ms |
| `rtt_penalty` | `20` | points |
| `restart_count_threshold` | `5` | restarts |
| `restart_count_penalty` | `30` | points |

```bash
curl http://localhost:8080/api/metrics-config

curl -X POST http://localhost:8080/api/metrics-config -H 'Content-Type: application/json' -d '{
  "dns_latency_threshold": 50, "dns_latency_penalty": 20,
  "tcp_retrans_threshold": 50, "tcp_retrans_penalty": 20,
  "packet_loss_threshold": 20, "packet_loss_penalty": 20,
  "rtt_threshold": 200, "rtt_penalty": 20,
  "restart_count_threshold": 5, "restart_count_penalty": 30
}'
```

Send every field. Thresholds must be zero or more and penalties must be more than zero, or the request returns `400`.

> These settings are held in memory by the daemon that receives the request. They are not saved to MongoDB and are not copied to other nodes, and a daemon restart returns them to the defaults.

## Alerts

| Severity | Raised when |
|---|---|
| `critical` | A node becomes unhealthy; a pod becomes not ready, fails, or enters a non-running phase |
| `warning` | A node has pods in an unknown state; a pod's restart count reaches the threshold; a metric problem lowers a pod's score; a pod disappears from its node |
| `info` | Used by test alerts |

Each alert records its time, severity, source (`node` or `pod`), node, pod, namespace, message and details. Alerts appear on the **Health** page and are pushed to WebSocket clients as `node_health_alert` messages.

Health alerts are separate from [Notifications](/docs/notifications/). To send alerts to Slack, Teams, Discord or email, configure the Notification extension.

### Test alert

```bash
curl "http://localhost:8080/api/test-alert?severity=critical"
```

`severity` is `critical`, `warning` (default) or `info`. `node` defaults to the answering daemon's node.

## Reading health

```bash
# Every node's health, its pods and the active alerts
curl http://localhost:8080/api/cluster/node-health
```

Health is also included in each node's entry of `/api/metrics` and of the metrics WebSocket, under `health`. The [scheduler](/docs/scheduling/) prefers nodes that report themselves healthy.

## Restarting a pod from the Health page

The **Health** page has a **Down Pod** button that deletes a pod so its controller recreates it. The chart does not grant the daemon permission to delete pods. See [Pod restart from the console](/docs/install-helm/#pod-restart-from-the-console).
