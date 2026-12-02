---
title: Multi-node coordination
description: How KernelEye daemons find each other, share metrics and health, and exchange broadcast, unicast and multicast messages without a central controller.
section: Features
order: 5
---
Every KernelEye daemon talks directly to the daemons on the other nodes. Each node publishes its own metrics and health, so every daemon holds an up-to-date view of the whole cluster. There is no central controller in the path.

:::diagram coordination

## Peer discovery

When it starts, and every 10 seconds after that, each daemon lists the cluster's nodes from the Kubernetes API and uses each node's `InternalIP` as a peer address.

If the Kubernetes API returns no nodes, the daemon falls back to a static list:

- the `PEERS` environment variable, either a comma-separated list of IPs or the path of a file with one IP per line, or
- the file `/etc/node-daemon/peers.txt`.

The daemon knows its own name and IP from `NODE_NAME` and `NODE_IP`, which the chart sets from the pod's node.

## Transport

Daemons use the host network, so each one is reachable at `http://<node-ip>:8080`. A message is sent as an HTTP `POST` of JSON to `/receive` on the target node, with a 3-second timeout. The receiving daemon logs the message, updates its counters and passes it to every handler registered for that event type.

## What is shared automatically

| Event | Sent | Contents | Used by |
|---|---|---|---|
| `METRIC_UPDATE` | every 5 s, broadcast | The node's full metrics snapshot: node, pod and container metrics and health | Cluster-wide metrics stream, autoscaling, routing, notifications, the scheduler |
| `NODE_HEALTH_UPDATE` | every 5 s, broadcast | The node's health summary and pod health | Health monitoring in the console |
| `HEALTH_ALERT` | when an alert is raised, broadcast | The alert | Recorded in each node's message log |

Routing and scaling decisions are not sent as peer messages. They coordinate through shared state instead:

- **Scaling and automatic routing** claim each action in MongoDB, so exactly one daemon acts. See [Architecture](/docs/architecture/#where-decisions-are-made).
- **Routing redirects** are Kubernetes objects (a `CiliumLocalRedirectPolicy` or the Service itself), so every node sees them.
- **Connect-time redirect entries** are kept in the `ebpf-dnat-redirects` ConfigMap, which every daemon watches.

## Messages

A message has this shape:

```json
{
  "event": "STATE_UPDATE",
  "type": "UNICAST",
  "sender": "worker-1",
  "sender_ip": "172.18.0.3",
  "targets": ["172.18.0.4"],
  "target_nodes": ["worker-2"],
  "payload": { "status": "active", "load": 0.5 },
  "timestamp": 1733150000,
  "action": "UPDATE_STATE"
}
```

| Field | Values |
|---|---|
| `event` | `HANDSHAKE`, `DISCOVERY`, `SCHEDULING`, `STATE_UPDATE`, `METRIC_UPDATE`, `NODE_HEALTH_UPDATE`, `HEALTH_ALERT`, `ERROR` |
| `type` | `BROADCAST`, `UNICAST`, `MULTICAST`. Set by the sending daemon, together with `sender`, `sender_ip` and `timestamp` (Unix seconds). |
| `targets` | Target node IPs |
| `target_nodes` | Target node names; resolved to IPs |
| `action` | `NONE`, `UPDATE_STATE`, `REROUTE` |

## Delivery modes

| Mode | Endpoint | Delivers to |
|---|---|---|
| Broadcast | `POST /api/comm/broadcast` | Every known peer |
| Unicast | `POST /api/comm/unicast` | Exactly one node, named in `targets` or `target_nodes` |
| Multicast | `POST /api/comm/multicast` | One or more chosen nodes |

`event` is required. A unicast with anything other than one valid target, or a multicast with no valid target, returns `400`.

```bash
curl -X POST http://localhost:8080/api/comm/multicast -H 'Content-Type: application/json' -d '{
  "event": "METRIC_UPDATE",
  "target_nodes": ["worker-1", "worker-2"],
  "payload": { "cpu": 45, "memory": 60 }
}'
```

Messages you send this way are delivered and logged. Built-in handlers act only on `METRIC_UPDATE` and `NODE_HEALTH_UPDATE`; other events are recorded in the message log for your own tooling or extensions.

## Message log and statistics

Each daemon keeps its 200 most recent sent and received messages in memory.

```bash
# This node's statistics: counts by mode, peer count and peer list
curl http://localhost:8080/api/comm/stats

# Messages from every node, newest first
curl "http://localhost:8080/api/comm/logs?scope=cluster&limit=100"

# Peer health of the answering daemon
curl http://localhost:8080/api/comm/health
```

Each log entry records the direction (`SENT` or `RECEIVED`), mode, event, source, targets, which targets were delivered and which failed, and the payload.

Routine `METRIC_UPDATE` receipts are not written to the daemon log unless `daemon.verboseLogs` is on, because they arrive from every peer every few seconds.

## In the console

The **Federation** page shows a cluster snapshot, a form for sending broadcast, unicast and multicast messages to selected nodes, and a live message log.

## Security

Peer messages are plain HTTP without authentication. Any client that can reach port 8080 on a node can send messages to it. Restrict port 8080 to the cluster network. See [Security](/docs/security/).
