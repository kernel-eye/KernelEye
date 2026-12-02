---
title: Metric attribution
description: How KernelEye maps process IDs and IP addresses from kernel events to nodes, pods and containers.
section: Concepts
order: 4
---
The kernel knows processes, sockets and IP addresses. It does not know pods. Every eBPF event carries a process ID (PID), and network events also carry source and destination IPv4 addresses. The daemon turns these into Kubernetes identities.

## Keys

| Level | Key format | Example |
|---|---|---|
| Node | node name | `worker-1` |
| Pod | `namespace/pod` | `shop/checkout-7d9f8c-x2k4q` |
| Container | `namespace/pod/container` | `shop/checkout-7d9f8c-x2k4q/app` |

These keys appear in every API response and in the console.

## Node attribution

Each daemon only sees its own node's kernel. Everything it collects belongs to the node named in its `NODE_NAME` environment variable, which the chart sets from `spec.nodeName`. If `NODE_NAME` is missing, the node is reported as `unknown`.

## Pod attribution

The daemon tries two methods, in order.

### 1. By process ID

The daemon resolves the event's PID to a container:

1. It reads the process's network namespace from `/proc/<pid>/ns/net` and matches it to a container on the node.
2. If that fails, it reads `/proc/<pid>/cgroup` and extracts the container ID from the cgroup path. It recognises containerd (`cri-containerd-<id>.scope`), CRI-O (`crio-<id>.scope`) and plain 64-character container IDs under a `kubepods` path.
3. It looks the container ID up in a cache of the node's pods, built from the Kubernetes API and refreshed every 30 seconds.

A successful lookup is cached for 60 seconds. A failed lookup is not retried for 10 seconds, so a burst of events from a short-lived process does not cause a burst of `/proc` reads.

The daemon runs in the host PID namespace (`hostPID: true`), which is what lets it read `/proc/<pid>` for processes in every pod.

### 2. By source IP

If the PID lookup fails, the daemon uses the event's source IP. Every 5 seconds it lists the pods on its node from the Kubernetes API and builds a map from pod IP to `namespace/pod`.

### Which metrics use which method

| Metric | Method |
|---|---|
| `dns_latency` | PID, then source IP |
| `tcp_metrics` | PID, then source IP |
| `rtt` (connect latency) | Source IP only |
| `sched_latency` | PID only |
| `disk_io` | PID only |

Events that match neither method count towards the node totals but not towards any pod.

## Container attribution

Once the pod is known:

- If the pod has one container, the event belongs to that container.
- If it has several, the daemon looks for each container's ID in `/proc/<pid>/cgroup`. If none matches, for example because the process has already exited, the event is attributed to the first container in the pod.

Container IDs are reported without the `containerd://` prefix.

## Cluster-wide view

Each daemon attributes only its own node's events. Daemons then share their pod metrics with each other every 5 seconds (see [Multi-node coordination](/docs/multi-node-coordination/)). Autoscaling and routing read a pod's metrics from whichever node runs it, so a Deployment spread across nodes is judged on all its pods.

## System namespaces

When the daemon lists a node's pods for `/api/metrics`, it adds an empty entry for every pod with an IP so that new pods appear before their first event. It skips pods in `kube-system`, `kube-public`, `kube-node-lease`, `local-path-storage`, `ebpf-telemetry` and its own namespace. Pods in those namespaces still appear once they produce events. The console hides system namespaces.

## Limitations

- **Host-network pods** share the node's IP, so IP-based attribution cannot tell them apart. PID-based attribution still works for DNS and TCP metrics.
- **IPv4 only.** The network programs read IPv4 addresses.
- **Very short-lived processes** may exit before the daemon reads `/proc`, so their events can fall back to IP attribution or count only at node level.
- **Connection topology** resolves pod names from the answering daemon's node, so the far end of a cross-node connection may show only its IP. See [Topology](/docs/topology/).
