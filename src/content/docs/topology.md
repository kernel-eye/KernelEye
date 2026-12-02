---
title: Topology
description: The live graph of pod-to-pod TCP connections, the pod panel and the pod actions behind it.
section: Features
order: 10
---
The **Topology** page draws the TCP connections KernelEye sees between pods as a live graph. Nodes in the graph are pods; edges are connections. Click a pod to see its details, read its logs or act on it.

## Where the data comes from

The TCP eBPF program reports every connection's state changes, RTT samples, retransmissions and loss events. The daemon keeps a connection table from these events: source and destination IP, port and pod, TCP state, last smoothed and minimum RTT, congestion window, event count, and first and last seen times. A connection with no events for 2 minutes is removed.

The page reloads the graph every 8 seconds from:

```bash
curl "http://localhost:8080/api/connections/topology?filter=established"
```

| `filter` | Connections returned |
|---|---|
| `established` (default) | Connections in the `ESTABLISHED` state |
| `pod-to-pod` | Connections where both ends are known pods |
| `all` | Every tracked connection |

The response also has `stats` with `total_connections`, `established_connections` and `pod_to_pod_connections`.

For one pod's connections:

```bash
curl "http://localhost:8080/api/connections/pod?namespace=shop&pod=checkout-7d9f8c-x2k4q"
```

> Each daemon tracks the connections on its own node and resolves pod names for its own node's pods. The far end of a connection to another node may show only its IP address.

## Pod panel

Selecting a pod shows its health and metrics and offers these actions:

| Action | What happens | API |
|---|---|---|
| Logs | Shows the last 100 lines of the pod's log | `GET /api/pod/logs?namespace=&pod=&lines=100` |
| Restart Pod | Deletes the pod so its controller recreates it | `POST /api/pod/action` with `"action": "restart"` |

Restarting needs permission to delete pods, which the chart does not grant. See [Pod restart from the console](/docs/install-helm/#pod-restart-from-the-console).

The panel also shows a **Delete Pod** button. The API does not support a separate delete action in this release and answers `Unknown action: delete`; use **Restart Pod**.

## Pod actions API

`POST /api/pod/action` accepts:

| `action` | Effect |
|---|---|
| `restart` | Deletes the pod. Needs pod `delete` permission. |
| `scale` | Sets the replica count of the Deployment that owns the pod to `replicas` |
| `health` | Returns the pod's phase, node, IP, readiness, conditions and container statuses |
| `logs` | Returns the last lines of the pod's log |
| `isolate` | **Not implemented yet.** Returns success with a note; no NetworkPolicy is created. |

```bash
curl -X POST http://localhost:8080/api/pod/action -H 'Content-Type: application/json' \
  -d '{"action": "scale", "namespace": "shop", "pod_name": "checkout-7d9f8c-x2k4q", "replicas": 3}'
```

```json
{
  "success": true,
  "message": "Deployment checkout scaled to 3 replicas",
  "data": { "deployment": "checkout", "replicas": 3 }
}
```

## eBPF pod actions (preview)

`POST /api/pod/ebpf-action` accepts `traffic_control`, `connection_reset`, `priority_boost`, `drain_connections`, `block_traffic` and `trace_enable`.

> These actions are a preview. The API validates the request, looks up the pod IP, and returns a description of what the action would do, but it does not load any program or change the kernel datapath. Do not rely on them to limit, block or drain traffic.

See [REST API](/docs/rest-api/#pods) for the request fields.
