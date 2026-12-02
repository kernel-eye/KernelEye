---
title: Logs and debugging
description: Read the daemon, scheduler and console logs, turn on verbose logging, and inspect eBPF programs, peers and stored data.
section: Operations
order: 2
---
## Daemon logs

The daemon runs one pod per node in the `ebpf-telemetry` namespace.

```bash
# List the daemon pods and their nodes
kubectl -n ebpf-telemetry get pods -l app.kubernetes.io/name=ebpf-daemon -o wide

# Recent logs from one daemon pod
kubectl -n ebpf-telemetry logs daemonset/ebpf-daemon --tail=100

# Follow every daemon pod
kubectl -n ebpf-telemetry logs -l app=ebpf-daemon -f --tail=200

# One pod
kubectl -n ebpf-telemetry logs -f <ebpf-daemon-pod> --tail=200

# The init step that waits for MongoDB
kubectl -n ebpf-telemetry logs <ebpf-daemon-pod> -c wait-for-mongo
```

`kubectl logs daemonset/ebpf-daemon` shows only one pod. Most problems are specific to a node, so check the pod on the node in question.

### Log prefixes

| Prefix | Area |
|---|---|
| `[Main]` | Startup and shutdown |
| `[Loader]`, `[DiskIO]` | Loading and attaching eBPF programs |
| `[SchedLatency]`, `[Container Mapper]` | Scheduling latency collection and pod/container attribution |
| `[API]`, `[WebSocket]` | API server and live streams |
| `[COMM]` | Peer messages |
| `[Scaling]` | Autoscaling decisions |
| `[Routing]`, `[RoutingStore]` | Routing policies and redirects |
| `[Notification]`, `[Notification] [EMAIL]` | Notification extension |
| `[Config]` | Health threshold changes |

### Verbose logging

By default the daemon does not log individual events. To log every DNS query, TCP event and peer message:

```bash
helm upgrade kerneleye oci://<registry>/charts/kerneleye --version <version> \
  --namespace ebpf-telemetry --reuse-values --set daemon.verboseLogs=true
```

This sets `KERNELEYE_VERBOSE_LOGS=true`. It produces more than 1 MB of logs per minute on a busy node and Kubernetes rotates away the startup messages within minutes. Turn it off when you are done.

## Check the eBPF programs

At startup each program logs whether it loaded and attached. A failure is a warning, and the daemon carries on without that metric:

```bash
kubectl -n ebpf-telemetry logs <ebpf-daemon-pod> | grep -E 'WARNING|Attached|loaded'
```

Check the connect-time redirect program on a node:

```bash
curl http://localhost:8080/api/dnat/status
curl http://localhost:8080/api/dnat/entries
```

`status` reports `loaded`, `attached`, `attach_path`, `map_available` and any `load_error` or `attach_error`.

## Call the daemon directly

```bash
kubectl -n ebpf-telemetry port-forward svc/ebpf-daemon 8080:8080
curl http://localhost:8080/health
curl http://localhost:8080/ready
```

The Service sends you to one daemon pod. To talk to a specific node's daemon, forward to its pod instead:

```bash
kubectl -n ebpf-telemetry port-forward pod/<ebpf-daemon-pod> 8080:8080
```

## Check peers

```bash
# Peers known to this daemon
curl http://localhost:8080/api/comm/stats

# Recent messages from every node
curl "http://localhost:8080/api/comm/logs?scope=cluster&limit=50"

# DNS metrics gathered from every daemon, with any peers that did not answer
curl http://localhost:8080/api/dns/pods/all
```

`peer_count` should equal the number of nodes. `/api/dns/pods/all` reports `peers_attempted`, `peers_responded` and `peer_errors`.

## Notifications and email

Alerts may be sent by any daemon, so check every pod:

```bash
for p in $(kubectl get pods -l app=ebpf-daemon -n ebpf-telemetry -o jsonpath='{.items[*].metadata.name}'); do
  node=$(kubectl get pod "$p" -n ebpf-telemetry -o jsonpath='{.spec.nodeName}')
  echo "========== $p (node: $node) =========="
  kubectl logs "$p" -n ebpf-telemetry --tail=1000 2>/dev/null | grep '\[Notification\]' || true
done
```

Replace `'\[Notification\]'` with `'\[EMAIL\]'` for email only. After **Send test notification** you should see one of:

- `[Notification] [EMAIL] Test: sending to ... via smtp.gmail.com:587`
- `[Notification] [EMAIL] Test: sent successfully to N recipient(s)`
- `[Notification] [EMAIL] Test FAILED: ...` (for example an SMTP authentication, dial or STARTTLS error)
- `[Notification] [EMAIL] getEmailConfig: skipped — ...` (a missing setting such as `email_enabled`, `smtp_host` or `email_to`)

## Scheduler logs

```bash
kubectl -n ebpf-telemetry logs deployment/kerneleye-scheduler -f
```

Every placement is logged as `[Scheduler] Bound pod <namespace>/<pod> to node <node> (score=... base=... metrics=... health=...)`. `metrics=false` means the node had no fresh metrics and got the unknown score.

## Console logs

```bash
kubectl -n ebpf-telemetry logs deployment/kerneleye-ui
```

These are nginx access and error logs. A `502` on `/api/...` means nginx could not reach the daemon Service.

## Inspect stored data

Open a MongoDB shell in the bundled replica set:

```bash
kubectl -n ebpf-telemetry exec -it kerneleye-mongo-0 -- mongosh kerneleye
```

Then, for example:

```javascript
db.scaling_rules.find().pretty()
db.routing_policies.find({}, { policy_name: 1, status: 1 }).pretty()
db.extension_notification_config.findOne({ key: "default" }, { config: 1, updated_at: 1, _id: 0 })
```

If `kerneleye-mongo-0` is not the primary, run the queries on the member that is, or read with `db.getMongo().setReadPref("secondaryPreferred")`.

## Kubernetes events

```bash
kubectl -n ebpf-telemetry get events --sort-by=.lastTimestamp
```
