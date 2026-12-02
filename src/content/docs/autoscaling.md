---
title: Autoscaling
description: Scale Deployments on kernel-measured latency with simple rules that are checked every five seconds.
section: Features
order: 3
---
CPU and memory tell you how busy a pod is, not how slow it feels to its users. KernelEye scales Deployments on the latency it measures in the kernel: DNS latency, TCP connect latency, retransmissions, and disk read or write latency.

:::diagram scaling-loop

## Rules

A scaling rule targets one Deployment and one metric.

| Field | Required | Default | Description |
|---|---|---|---|
| `namespace` | yes | — | Namespace of the Deployment |
| `deployment` | yes | — | Deployment name |
| `metric` | yes | — | `dns_latency`, `rtt`, `tcp_retrans`, `disk_read_latency` or `disk_write_latency` |
| `operator` | no | `>` | `>`, `>=`, `<` or `<=` |
| `threshold` | yes | — | Value to compare with, in the metric's unit |
| `action` | no | `scale_up` for `>` and `>=`, `scale_down` for `<` and `<=` | `scale_up` or `scale_down` |
| `step` | no | `1` | Replicas added or removed per action |
| `minReplicas` | no | `1` | Lower limit |
| `maxReplicas` | no | `5` | Upper limit |
| `enabled` | no | `false` | Only enabled rules are evaluated |
| `useCustomScheduler` | no | `false` | When the rule scales, also set the Deployment's `schedulerName` to `kerneleye-scheduler` |

> `enabled` defaults to `false` when you create a rule through the API. Send `"enabled": true` or toggle the rule on afterwards.

### Metrics and units

| `metric` | Value used | Unit |
|---|---|---|
| `dns_latency` | Average DNS latency over the events since the previous reading | nanoseconds |
| `rtt` | Average TCP connect latency over the events since the previous reading | nanoseconds |
| `tcp_retrans` | Retransmissions of the pod since the daemon started (cumulative) | count |
| `disk_read_latency` | Average read latency of the pod since the daemon started | nanoseconds |
| `disk_write_latency` | Average write latency of the pod since the daemon started | nanoseconds |

So a threshold of 50 ms DNS latency is `50000000`.

## How rules are evaluated

Every daemon runs the scaling controller. Every 5 seconds, and whenever a rule changes or new metrics arrive, it does the following for each enabled rule:

1. **Find the pods.** It lists the Deployment's pods with its label selector. Pods that are terminating or not `Running` are skipped.
2. **Compute the value.** For each pod it reads the metric from the cluster-wide view, wherever the pod runs, and averages the pods that have a *current* value. A pod's value is current for 20 seconds after its last new event. There is no fallback to node-level metrics, so another workload's traffic cannot scale this Deployment.
3. **Compare.** It applies the operator and threshold.
4. **Wait for a sustained breach.** The condition must hold for 10 seconds without a break. One slow request cannot cause scaling.
5. **Compute the new size.** Current replicas plus or minus `step`, kept within `minReplicas` and `maxReplicas`. If the size does not change, nothing happens.
6. **Claim the action.** Every daemon evaluates every rule, so the first daemon to claim the rule in MongoDB acts. A claim blocks every daemon from acting on that rule for 30 seconds.
7. **Scale.** It updates `spec.replicas` on the Deployment and records `lastAction`, `lastActionAt`, `lastValue`, `lastFrom` and `lastTo` on the rule.

Rules are read from MongoDB every 10 seconds and immediately when a change stream reports a change.

If a rule has no current data, for example because the Deployment's pods are idle, it does nothing and any earlier breach is forgotten.

## Create a rule

### From the console

1. Open **Scaling** and pick a namespace and Deployment.
2. Choose the metric, operator and threshold.
3. Choose the action, step, and minimum and maximum replicas.
4. Enable the rule.

The page shows each Deployment's current replicas, the latest metric value and the last scaling action. It also shows which nodes the Deployment's pods run on.

### From the API

```bash
curl -X POST http://localhost:8080/api/scaling/rules -H 'Content-Type: application/json' -d '{
  "namespace": "shop",
  "deployment": "checkout",
  "metric": "rtt",
  "operator": ">",
  "threshold": 20000000,
  "action": "scale_up",
  "step": 1,
  "minReplicas": 2,
  "maxReplicas": 8,
  "enabled": true,
  "useCustomScheduler": true
}'
```

Pair it with a scale-down rule so the Deployment shrinks when latency recovers:

```bash
curl -X POST http://localhost:8080/api/scaling/rules -H 'Content-Type: application/json' -d '{
  "namespace": "shop",
  "deployment": "checkout",
  "metric": "rtt",
  "operator": "<",
  "threshold": 5000000,
  "action": "scale_down",
  "step": 1,
  "minReplicas": 2,
  "maxReplicas": 8,
  "enabled": true
}'
```

Manage rules with `PUT /api/scaling/rules/{id}`, `POST /api/scaling/rules/{id}/toggle` and `DELETE /api/scaling/rules/{id}`. See [REST API](/docs/rest-api/#scaling).

## Scaling with the KernelEye scheduler

With `useCustomScheduler: true`, the controller sets the Deployment's pod template `schedulerName` to `kerneleye-scheduler` the first time the rule scales it. New pods are then placed by the [metrics-aware scheduler](/docs/scheduling/). Scaling decides how many pods run; scheduling decides where they run.

Changing the pod template starts a rolling update, so existing pods are replaced too. Set `schedulerName` in the Deployment yourself if you want to avoid that rollout during an incident.

If you renamed the scheduler with `scheduler.name`, set `SCALING_SCHEDULER_NAME` on the daemon to the same name.

## Checking that it works

Watch the replica count:

```bash
kubectl get deploy -n shop checkout -w
```

Look for `[Scaling]` lines in the daemon logs. Each action is logged with the rule, the value, the threshold and the replica change:

```bash
kubectl -n ebpf-telemetry logs -l app=ebpf-daemon --tail=200 | grep '\[Scaling\]'
```

Read the values the controller acts on:

```bash
curl http://localhost:8080/api/scaling/metrics/latest
```

## Limits

- Only Deployments can be scaled.
- MongoDB is required. Without it, the controller does not start.
- KernelEye does not coordinate with a HorizontalPodAutoscaler. Do not point both at the same Deployment.
