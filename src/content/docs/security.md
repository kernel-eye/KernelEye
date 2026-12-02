---
title: Security
description: What KernelEye can access, what it exposes, and how to lock it down before production use.
section: Operations
order: 5
---
KernelEye needs deep access to each node to load eBPF programs, and its API can change workloads. Read this page before exposing it beyond your own machine.

## Privileged access

The daemon runs as a privileged pod on the host network (`hostNetwork: true`) and in the host process namespace (`hostPID: true`), with the `SYS_ADMIN`, `SYS_PTRACE`, `NET_ADMIN` and `BPF` capabilities. It mounts `/sys/fs/bpf`, `/sys/kernel/debug`, `/lib/modules`, `/usr/src` and, read-only, the host cgroup tree.

- Install KernelEye in a dedicated namespace.
- Restrict who can create pods, exec into pods or edit workloads in that namespace.
- Only that namespace needs the `privileged` Pod Security level.

## No authentication

Neither the console nor the API has a login. Anyone who can reach them can:

- view cluster data, including pod names, IPs, labels and logs,
- create, change and delete scaling rules and routing policies,
- scale Deployments and change Service selectors through those rules and policies,
- read and change notification settings, including the SMTP password,
- send messages to the daemons.

Do not expose the console or the API to the internet. Put them behind an authenticating proxy, or keep them reachable only through `kubectl port-forward`.

## Network exposure

The daemon listens on port 8080 of every node, because it uses the host network. Daemons also accept peer messages on `/receive` without authentication.

- Restrict port 8080 to the cluster network with a firewall or security group.
- The API sends `Access-Control-Allow-Origin: *`, so do not rely on browser same-origin rules to protect it.

## Kubernetes permissions

The daemon's ClusterRole lets it read nodes, pods, services, endpoints and namespaces, update Services and EndpointSlices, update and delete Deployments, ReplicaSets and DaemonSets, manage ConfigMaps, and manage Cilium local redirect policies. The full list is on the [Architecture](/docs/architecture/#permissions) page.

The chart does not grant `delete` on pods. If you add it so the console can restart pods, anyone who can open the console can delete pods. Prefer a namespaced `Role` and `RoleBinding` to a cluster-wide grant.

## Data at rest

- MongoDB holds scaling rules, routing policies and notification settings. Notification settings include webhook URLs and, if email is enabled, the SMTP password in plain text.
- The bundled MongoDB runs without authentication. For production, use an external MongoDB with authentication and pass its connection string through a Secret (`mongo.existingSecret.name`).
- Metrics are held only in daemon memory.

## What KernelEye changes in your cluster

| Feature | Changes |
|---|---|
| Autoscaling | `spec.replicas`, and optionally `spec.template.spec.schedulerName`, of Deployments named in rules |
| Routing, `local` scope | Creates and deletes `CiliumLocalRedirectPolicy` objects; adds and removes the winner label on candidate pods |
| Routing, `cluster` scope | Changes the frontend Service's selector and target port, and restores them on expiry |
| Scheduler | Binds pods that select it |
| Pod actions | Deletes pods (restart) and scales Deployments, when called |

Review rules and policies like any other change to production workloads.
