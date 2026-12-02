---
title: Configuration
description: Every Helm value in the KernelEye chart, with its default and what it controls.
section: Getting started
order: 5
---
Set values with `--set key=value` or a values file passed with `-f`. Apply changes to an existing installation with `helm upgrade --reuse-values`, using the same chart source as the installation.

```bash
helm upgrade kerneleye oci://<registry>/charts/kerneleye --version 0.1.0 \
  --namespace ebpf-telemetry --reuse-values -f kerneleye-values.yaml
```

## Global

| Value | Default | Description |
|---|---|---|
| `clusterDomain` | `cluster.local` | Cluster DNS domain, used to build in-cluster Service addresses for the scheduler and console. |
| `clusterName` | `""` | Name shown in the console header. |
| `imagePullSecrets` | `[]` | Pull secrets added to every KernelEye pod. |

## Daemon

The daemon runs as the DaemonSet `ebpf-daemon`, one pod per node. It also hosts routing, autoscaling, health monitoring, extensions and the API.

| Value | Default | Description |
|---|---|---|
| `daemon.image.repository` | published `kerneleye-daemon` image | Daemon image. The scheduler uses it too, unless overridden. |
| `daemon.image.tag` | `""` (chart `appVersion`, `0.1.0`) | Image tag. |
| `daemon.image.pullPolicy` | `IfNotPresent` | Image pull policy. |
| `daemon.port` | `8080` | Port used by the `ebpf-daemon` Service, the container port and the health probes. Leave it at `8080`: see the note below. |
| `daemon.service.type` | `ClusterIP` | Type of the `ebpf-daemon` Service. |
| `daemon.service.sessionAffinity` | `ClientIP` | Pins each client to one daemon pod, like `kubectl port-forward` does, so stateful views such as notifications and logs stay consistent. |
| `daemon.waitForMongo` | `true` | Adds a `wait-for-mongo` init container that waits until MongoDB answers. Without MongoDB the daemon still runs, but scaling rules, routing policies and notification settings are disabled. |
| `daemon.verboseLogs` | `false` | Logs every DNS query, TCP event and peer message. Very noisy (more than 1 MB per minute on a busy node). For debugging only. |
| `daemon.extraEnv` | `[]` | Extra environment variables for the daemon container, for example `TTL_SWEEP_MS`. See [Environment variables](/docs/environment-variables/). |
| `daemon.resources` | requests `100m` CPU / `128Mi`, limits `500m` / `512Mi` | Container resources. |
| `daemon.nodeSelector` | `{}` | Limits the nodes that run the daemon. |
| `daemon.tolerations` | `[{operator: Exists}]` | Tolerates every taint, so the daemon runs on every node including control-plane nodes. |
| `daemon.affinity` | `{}` | Pod affinity rules. |
| `daemon.priorityClassName` | `""` | Priority class for daemon pods. |
| `daemon.podAnnotations` | `{}` | Extra pod annotations. The Prometheus scrape annotations are always set. |

> **About `daemon.port`.** The daemon process listens on port 8080, and daemons on different nodes reach each other on port 8080. Changing `daemon.port` changes the Service, container port and probes but not the port the process listens on, so the pods fail their probes. Keep the default and free port 8080 on every node.

## Scheduler

The metrics-aware secondary scheduler. Pods opt in with `schedulerName: kerneleye-scheduler`. See [Scheduling](/docs/scheduling/).

| Value | Default | Description |
|---|---|---|
| `scheduler.enabled` | `true` | Installs the scheduler Deployment. |
| `scheduler.name` | `kerneleye-scheduler` | Scheduler name that pods select. Also the name of its Deployment, ServiceAccount and ClusterRole. |
| `scheduler.image.repository` | `""` (daemon image) | Scheduler image. |
| `scheduler.image.tag` | `""` (daemon tag) | Scheduler image tag. |
| `scheduler.image.pullPolicy` | `IfNotPresent` | Image pull policy. |
| `scheduler.metricsStaleAfter` | `10s` | Node metrics older than this are treated as unknown. |
| `scheduler.unknownScore` | `50` | Base score (0 to 100) for a node without fresh metrics. |
| `scheduler.filterDiskPressure` | `true` | Skips nodes with the `DiskPressure` condition. |
| `scheduler.filterMemoryPressure` | `true` | Skips nodes with the `MemoryPressure` condition. |
| `scheduler.filterPidPressure` | `true` | Skips nodes with the `PIDPressure` condition. |
| `scheduler.extraEnv` | `[]` | Extra environment variables, for example `SCHEDULER_WORKERS`. |
| `scheduler.resources` | requests `50m` / `64Mi`, limits `300m` / `256Mi` | Container resources. |
| `scheduler.nodeSelector` | `{}` | Node selector for the scheduler pod. |
| `scheduler.tolerations` | `[]` | Tolerations for the scheduler pod. |
| `scheduler.affinity` | `{}` | Affinity for the scheduler pod. |

> If you change `scheduler.name`, also set `SCALING_SCHEDULER_NAME` to the same value in `daemon.extraEnv`. Scaling rules that switch a Deployment to the KernelEye scheduler use `kerneleye-scheduler` otherwise.

## Console

The console is a React app served by nginx. nginx forwards `/api`, `/ws` and `/metrics` to the daemon Service.

| Value | Default | Description |
|---|---|---|
| `ui.enabled` | `true` | Installs the console. |
| `ui.replicas` | `1` | Number of console pods. |
| `ui.image.repository` | published `kerneleye-ui` image | Console image. |
| `ui.image.tag` | `""` (chart `appVersion`) | Image tag. |
| `ui.image.pullPolicy` | `IfNotPresent` | Image pull policy. |
| `ui.apiBase` | `""` | Empty means the browser calls the API through the console's own address (recommended). Set a URL only if you expose the daemon API separately. |
| `ui.service.type` | `ClusterIP` | `ClusterIP`, `NodePort` or `LoadBalancer`. |
| `ui.service.port` | `80` | Service port. |
| `ui.service.nodePort` | `null` | Fixed node port, used only when the type is `NodePort`. |
| `ui.ingress.enabled` | `false` | Creates an Ingress for the console. |
| `ui.ingress.className` | `""` | Ingress class. |
| `ui.ingress.annotations` | `{}` | Ingress annotations. Raise the proxy read timeout so WebSockets stay open. |
| `ui.ingress.hosts` | `kerneleye.local`, path `/` | Hosts and paths. |
| `ui.ingress.tls` | `[]` | TLS settings, for example a `secretName` and `hosts`. |
| `ui.resources` | requests `20m` / `32Mi`, limits `200m` / `128Mi` | Container resources. |
| `ui.nodeSelector`, `ui.tolerations`, `ui.affinity` | empty | Placement of the console pods. |

## MongoDB

MongoDB stores scaling rules, routing policies and notification settings.

| Value | Default | Description |
|---|---|---|
| `mongo.enabled` | `true` | `true` deploys a MongoDB replica set with the chart. `false` uses your own MongoDB. |
| `mongo.externalUri` | `""` | Connection string of your MongoDB, used when `mongo.enabled=false`. Required in that case unless you set `mongo.existingSecret.name`. |
| `mongo.existingSecret.name` | `""` | Secret that holds the connection string. Takes precedence over `externalUri`. |
| `mongo.existingSecret.key` | `uri` | Key in that Secret. |
| `mongo.database` | `kerneleye` | Database name. |
| `mongo.image.repository` | `mongo` | Bundled MongoDB image. Also used by the daemon's `wait-for-mongo` init container. |
| `mongo.image.tag` | `"7.0"` | Image tag. |
| `mongo.image.pullPolicy` | `IfNotPresent` | Image pull policy. |
| `mongo.replicas` | `3` | Replica set members. `3` is highly available; `1` is fine for trying KernelEye. |
| `mongo.replicaSetName` | `rs0` | Replica set name. |
| `mongo.persistence.enabled` | `true` | Uses a PersistentVolumeClaim per member. |
| `mongo.persistence.size` | `5Gi` | Volume size per member. |
| `mongo.persistence.storageClass` | `""` (cluster default) | StorageClass for the volumes. |
| `mongo.resources` | `{}` | Container resources. |
| `mongo.nodeSelector`, `mongo.tolerations`, `mongo.affinity` | empty | Placement of the MongoDB pods. |

Your own MongoDB must be a replica set, because KernelEye uses a change stream to pick up scaling rule changes immediately.

### Collections

| Collection | Contents |
|---|---|
| `scaling_rules` | Scaling rules and their last action |
| `routing_policies` | Routing policies, their status and history |
| `extension_notification_config` | Notification extension settings, in one document with `key: "default"` |

## Example values file

```yaml
clusterName: prod-eu-1
mongo:
  replicas: 3
  persistence:
    size: 20Gi
    storageClass: gp3
ui:
  ingress:
    enabled: true
    className: nginx
    annotations:
      nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"
    hosts:
      - host: kerneleye.example.com
        paths: [{ path: /, pathType: Prefix }]
```
