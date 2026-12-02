---
title: Traffic routing
description: Routing policies that move a service's traffic to the healthiest backend pod when latency crosses a threshold, and restore it after a time limit.
section: Features
order: 2
---
A routing policy watches a service. When the pods behind it get slow, KernelEye picks a healthier backend pod and sends the service's traffic there. After a time limit, normal load balancing returns on its own.

:::diagram routing

## How a policy works

1. **Measure.** KernelEye averages the policy's metric over the monitored pods.
2. **Compare.** If the average is at or above `violation_threshold`, the policy is violated.
3. **Choose.** With the `best_pod` strategy, KernelEye ranks the candidate pods by their live metrics and labels the best one.
4. **Redirect.** KernelEye applies the redirect (see [Scopes](#scopes)).
5. **Expire.** When `ttl_seconds` have passed since the redirect was applied, KernelEye removes it and restores the original routing.

Every step is recorded in the policy's history (the 50 most recent entries) and status.

## Scopes

| Scope | Default metric | Monitored pods | How the redirect is applied | Needs Cilium |
|---|---|---|---|---|
| `local` (default) | `dns_latency` | Monitored pods on the evaluating daemon's node | Creates a `CiliumLocalRedirectPolicy` named after the policy in the target namespace. It sends traffic for the frontend service to local pods matching the backend label, on `backend_port`. | Yes, with local redirect policies enabled |
| `cluster` | `disk_io` (node disk latency) | Monitored pods on every node; for `disk_io`, the evaluating daemon's own node | Saves the Service's selector and ports in annotations, then points the Service's selector at the winner label and its `targetPort` at `backend_port`. Expiry restores the saved selector and ports. | No |

`cluster` scope annotates the frontend Service with `ebpf-daemon/original-selector`, `ebpf-daemon/original-ports` and `ebpf-daemon/redirect-policy` while a redirect is active.

### The connect-time data plane

KernelEye also loads a cgroup `connect4` eBPF program on every node that rewrites the destination of new connections inside the kernel, with no proxy in the path. Each daemon keeps it in sync with the `ebpf-dnat-redirects` ConfigMap. In this release, routing policies apply their redirects through the two methods in the table above and do not write entries to that ConfigMap. See [eBPF programs](/docs/ebpf-programs/#the-connect-time-redirect-program).

## Metrics

| `telemetry.metric` | Accepted aliases | Unit of the threshold |
|---|---|---|
| `dns_latency` | `dns`, `dns_us` | microseconds |
| `rtt` | `rtt_us` | microseconds |
| `sched_latency_us` | `sched_us` | microseconds |
| `disk_io` | — | microseconds (node average disk I/O latency) |

For `dns_latency` and `rtt`, KernelEye uses each pod's *current* value: the average over events since the last reading, ignored once a pod has had no new events for 20 seconds. An old incident cannot trigger a redirect.

Pods are monitored if their name contains `telemetry.monitor_pod_contains`. It defaults to the frontend service name.

## Strategies

| Strategy | Behaviour |
|---|---|
| `all` (default) | Redirects to every pod matching `action.backend_selector`. |
| `best_pod` | Ranks the pods matching `action.backend_candidates_selector` and labels the winner with `action.winner_label` (default `redirect-winner=yes`). The redirect then targets only the winner. |

With `best_pod`, pods are ranked by DNS latency (lowest wins). In `cluster` scope, pods are ranked first by their node's disk I/O latency, then by DNS latency. Expiry removes the winner label from the candidates.

## Policy fields

| Field | Required | Description |
|---|---|---|
| `policy_name` | yes | Unique name. Used in the API path and to name the redirect. |
| `namespace` | yes | Namespace of the frontend service. |
| `scope` | no | `local` (default) or `cluster`. |
| `frontend.service` | yes | Service to monitor and redirect. |
| `frontend.port` | yes | Service port, 1 to 65535. |
| `telemetry.metric` | no | See [Metrics](#metrics). Defaults by scope. |
| `telemetry.violation_threshold` | yes | Positive number. The policy is violated when the average is at or above it. |
| `telemetry.monitor_pod_contains` | no | Substring of the pod names to monitor. Defaults to `frontend.service`. |
| `action.type` | no | `redirect` (default). Any other value is evaluated but not applied. |
| `action.backend_selector` | yes | `key=value` label of the backend pods. |
| `action.backend_port` | yes | Port on the backend pods, 1 to 65535. |
| `action.protocol` | no | `TCP` (default). |
| `action.ttl_seconds` | yes | How long a redirect stays in place, in seconds. Positive. |
| `action.strategy` | no | `all` (default) or `best_pod`. |
| `action.backend_candidates_selector` | with `best_pod` | `key=value` label of the candidate pods. |
| `action.winner_label` | no | `key=value` label put on the winner. Default `redirect-winner=yes`. Required by `cluster` scope. |
| `action.target_namespace` | no | Namespace of the backend pods, if different. |
| `action.auto` | no | `true` applies the policy automatically when it stays violated. |
| `action.backend_service` | no | Optional backend service name, stored with the policy. |

## Create a policy

From the console, open **Routing** and create a policy. Or use the API:

```bash
curl -X POST http://localhost:8080/api/policies -H 'Content-Type: application/json' -d '{
  "policy_name": "redirect-service-a-to-c",
  "namespace": "test-services",
  "frontend": { "service": "service-a", "port": 5000 },
  "telemetry": { "metric": "dns_us", "violation_threshold": 1000, "monitor_pod_contains": "service-a" },
  "action": {
    "type": "redirect",
    "backend_selector": "app=service-c",
    "backend_port": 5003,
    "protocol": "TCP",
    "ttl_seconds": 300,
    "strategy": "best_pod",
    "backend_candidates_selector": "app=service-c",
    "winner_label": "redirect-winner=yes"
  }
}'
```

The response is `201 Created` with the stored policy.

## Trigger an evaluation

A policy is evaluated in one of three ways:

| Trigger | How |
|---|---|
| Manually | The **Evaluate** button in the console, or `POST /api/policies/{name}/evaluate` |
| From your own tooling | Call the same endpoint from a scheduled job or an alerting webhook |
| Automatically | Set `action.auto` to `true` |

```bash
curl -X POST http://localhost:8080/api/policies/redirect-service-a-to-c/evaluate
```

```json
{
  "applied": true,
  "message": "Violation triggered. Redirection applied.",
  "target_backend": "service-c-6d5f7b9c4-8kq2m",
  "ttl_seconds": 300,
  "details": [
    "Redirect policy applied",
    "Target backend: service-c-6d5f7b9c4-8kq2m",
    "Metric avg: 1840.22 (threshold 1000.00)"
  ],
  "metric_average": 1840.22,
  "metric": "dns_latency",
  "violation": true
}
```

If the threshold is not crossed, `applied` is `false` and the message is `Violation not triggered. No redirect applied.`

### Automatic policies

With `action.auto: true`, every daemon checks the policy every 5 seconds. A violation must last at least 10 seconds before KernelEye acts. Only one daemon applies it: the action is claimed in MongoDB, and the claim blocks other daemons for 30 seconds. While a redirect is active, the policy is not re-applied; the time limit restores the original route.

## Expiry

A background sweep runs every 30 seconds (set `TTL_SWEEP_MS` to change it, in milliseconds; `0` turns the sweep off). It expires every active redirect whose `ttl_seconds` have passed since it was applied. You can also expire a policy at any time:

```bash
curl -X POST http://localhost:8080/api/policies/redirect-service-a-to-c/expire
```

Deleting a policy also removes its active redirect.

## Status and history

`GET /api/policies/{name}` returns the policy with its status:

| Status field | Meaning |
|---|---|
| `last_evaluated_at` | Last evaluation |
| `last_applied_at`, `last_expired_at` | Last redirect and last expiry. A redirect is active when it was applied after the last expiry. |
| `last_decision` | `APPLIED`, `SKIPPED`, `EXPIRED` or `ERROR` |
| `last_avg_value`, `last_violation` | Last measured average and whether it violated the threshold |
| `last_target` | Pod chosen as the target |
| `last_lrp_name` | Name of the redirect object |
| `last_error` | Last error message |

History events are `CREATED`, `UPDATED`, `SKIPPED`, `APPLIED`, `EXPIRED` and `ERROR`. An `EXPIRED` event records why: `manual`, `auto-ttl` or `delete`.

## Requirements and limits

- `local` scope needs Cilium with local redirect policies. Enable them with `cilium config set enable-local-redirect-policy true`. Without Cilium, evaluation fails with an error about `ciliumlocalredirectpolicies`.
- `local` scope redirects to backend pods on the same node as the client, which is how Cilium local redirect policies work.
- `cluster` scope changes the Service object itself. Tools that manage the Service, such as Helm or GitOps controllers, may revert the change.
- Services in `kube-system` and the `kubernetes` API service are never redirected by the connect-time data plane.
