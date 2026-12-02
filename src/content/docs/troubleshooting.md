---
title: Troubleshooting
description: Symptoms, causes and fixes for common problems with installation, metrics, routing, scaling, scheduling and the console.
section: Operations
order: 3
---
Start with these commands:

```bash
kubectl -n ebpf-telemetry get pods -o wide
kubectl -n ebpf-telemetry get events --sort-by=.lastTimestamp
kubectl -n ebpf-telemetry logs daemonset/ebpf-daemon --tail=100
```

See [Logs and debugging](/docs/logs-debugging/) for more ways to look inside.

## Installation

| Symptom | Cause and resolution |
|---|---|
| Daemon pods are not created; events show `violates PodSecurity` | The namespace does not allow privileged pods. Run `kubectl label namespace ebpf-telemetry pod-security.kubernetes.io/enforce=privileged`. |
| Daemon stays in `Init:0/1` | It is waiting for MongoDB. Check `kubectl -n ebpf-telemetry get pvc` and the init Job logs (`kubectl -n ebpf-telemetry logs job/kerneleye-mongo-init-1`). A `Pending` volume usually means there is no default StorageClass. |
| Daemon is `Pending` with `didn't have free ports` | Port 8080 is in use on the node. Free it; the daemon must use port 8080. |
| Daemon pods fail their probes after changing `daemon.port` | The daemon process always listens on 8080. Set `daemon.port` back to `8080`. |
| Daemon is in `CrashLoopBackOff` and the log mentions BTF or `failed to load` | The node kernel lacks BTF or is older than 5.8. Check `ls /sys/kernel/btf/vmlinux` on the node. |
| Daemon exits with `Failed to attach DNS probes` | The DNS program is required. The kernel does not expose `udp_sendmsg` or `__udp_enqueue_schedule_skb` as kprobe targets. Check the kernel version and configuration. |
| `exec format error` | The node is not x86_64. Set `daemon.nodeSelector` to `kubernetes.io/arch: amd64`. |
| `ImagePullBackOff` | The cluster cannot reach the images. For kind, load them again with `kind load docker-image`. Otherwise check registry access and `imagePullSecrets`. |
| Scheduler stays in `Init:0/1` | Its `wait-for-daemon` step waits until the daemon's `/ready` answers. Confirm that the daemon pods are ready. |
| `kind create cluster` fails with `could not find a log line` | Run `sudo sysctl fs.inotify.max_user_instances=512 fs.inotify.max_user_watches=524288`, then try again. |
| Two `ebpf-daemon` DaemonSets, or a ClusterRole conflict | The Helm installation and the older development manifests are both installed. Remove one of them. |

## Metrics

| Symptom | Cause and resolution |
|---|---|
| Console opens but shows no data | Run `kubectl -n ebpf-telemetry get endpoints ebpf-daemon`. At least one address must be listed. Check `kubectl -n ebpf-telemetry logs deployment/kerneleye-ui` for `502` errors. |
| A metric is always zero | Its eBPF program did not attach on that node. Look for `WARNING` lines at daemon startup. |
| A pod has no metrics | It has produced no traffic of that kind yet, or its events could not be attributed. Host-network pods share the node IP and cannot always be told apart. See [Metric attribution](/docs/metric-attribution/). |
| Node is reported as `unknown` | `NODE_NAME` is not set. The chart sets it; check custom manifests. |
| Container metrics missing | The daemon could not read `/proc/<pid>` for the process. Check that the pod runs with `hostPID: true` and the Kubernetes client initialised (`[Main] Container Mapper initialized successfully`). |
| `packet_distribution` is always zero | Expected. Nothing feeds that collector in this release. |
| Only some nodes appear in cluster views | Peers are missing. Check `GET /api/comm/stats` (`peer_count`) and that port 8080 is reachable between nodes. |

## Routing

| Symptom | Cause and resolution |
|---|---|
| Evaluation fails with an error about `ciliumlocalredirectpolicies` | Cilium is not installed, or local redirect policies are disabled. Run `cilium config set enable-local-redirect-policy true`, or use `cluster` scope. |
| `missing required fields: ...` when creating a policy | Add the fields listed. See [Policy fields](/docs/traffic-routing/#policy-fields). |
| `Violation not triggered. No redirect applied.` | The monitored pods' average is below the threshold, or they have no current values. Thresholds are in microseconds. Check `monitor_pod_contains` matches the pod names. With `local` scope, only pods on the node of the daemon that evaluated are measured. |
| `winner_label is required for cluster redirection` | Set `action.winner_label` as `key=value`. |
| Redirect stays after its TTL | The TTL sweep is off (`TTL_SWEEP_MS=0`) or failing. Check `[Routing] TTL` log lines, or expire it with `POST /api/policies/{name}/expire`. |
| Service selector reverted after a `cluster` redirect | Another tool, such as Helm or a GitOps controller, manages the Service and restored it. |

## Autoscaling

| Symptom | Cause and resolution |
|---|---|
| Rule never scales | Check that it is `enabled`, that the threshold uses the metric's unit (nanoseconds for latency), and that `GET /api/scaling/metrics/latest` returns a value for the Deployment. The breach must last 10 seconds. |
| "Latest metric" is empty | The Deployment's pods have had no new events in the last 20 seconds, or its selector matches no running pods. |
| Scaling stops at a number | It reached `maxReplicas` or `minReplicas` (defaults 5 and 1). |
| Scales once, then waits | Each rule has a 30-second cooldown. |
| Rules are not saved | MongoDB is unreachable. The daemon logs `Failed to initialize MongoDB` at startup. |

## Scheduling

| Symptom | Cause and resolution |
|---|---|
| Pods stay `Pending` with `schedulerName: kerneleye-scheduler` | The scheduler is not running or no node is eligible (cordoned, not `Ready`, or under pressure). Check `kubectl -n ebpf-telemetry logs deployment/kerneleye-scheduler`. |
| Pod placed on a node it does not fit | The KernelEye scheduler does not check resource requests, taints or affinity. See [Scheduling limits](/docs/scheduling/#limits). |
| Log shows `metrics=false` | The node had no fresh, complete metrics, so it got `scheduler.unknownScore`. |

## Console actions

| Symptom | Cause and resolution |
|---|---|
| Restarting a pod from the console fails | The daemon cannot delete pods by default. See [Pod restart from the console](/docs/install-helm/#pod-restart-from-the-console). |
| **Delete Pod** returns `Unknown action: delete` | Not supported in this release. Use **Restart Pod**. |
| Health thresholds reset | They are held in memory by one daemon and reset when it restarts. See [Health monitoring](/docs/health-monitoring/#tunable-thresholds). |
| Live views disconnect behind an Ingress | Raise the Ingress proxy read timeout, for example `nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"`. |

## Notifications

| Symptom | Cause and resolution |
|---|---|
| No alerts arrive | Check `enabled`, that at least one threshold is set, and that the metric is one that is evaluated. Use **Send test notification**. |
| Teams or Slack receive nothing | The URL saved for that type is missing or is a Discord URL, which is never sent to Teams or Slack. |
| Emails are not sent | Look for `[Notification] [EMAIL] getEmailConfig: skipped` in the daemon logs. It names the missing setting. |
| Duplicate alerts | Each daemon evaluates every node, so the same alert can come from several daemons. |

## Report a problem

Open an issue in the KernelEye GitHub repository and include the Kubernetes version, the node kernel version, the output of `helm list -n ebpf-telemetry`, and the daemon log.
