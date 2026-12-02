---
title: Installing with Helm
description: Install KernelEye on a Kubernetes cluster with Helm, verify it and open the console.
section: Getting started
order: 3
---
This guide is for cluster administrators. It covers a Helm installation from start to finish. A new installation usually takes 10 to 15 minutes.

## What is installed

| Component | Kubernetes resource | Purpose |
|---|---|---|
| eBPF daemon | DaemonSet `ebpf-daemon` | Collects kernel metrics on every node. Serves the API, routing and autoscaling. |
| Scheduler | Deployment `kerneleye-scheduler` | Places pods using live metrics. Used only by workloads that select it. |
| Console | Deployment `kerneleye-ui` | Web interface. Forwards API requests to the daemon. |
| MongoDB | StatefulSet `kerneleye-mongo` | Stores scaling rules, routing policies and notification settings. An external MongoDB can be used instead. |

The chart also creates a ServiceAccount, ClusterRole and ClusterRoleBinding for the daemon and the scheduler, a `ebpf-daemon` Service, a `kerneleye-ui` Service, and a Job that initialises the MongoDB replica set.

Resource names are fixed rather than prefixed with the release name. Because the daemon uses the host network, only one installation per cluster is possible.

## Requirements

| Requirement | Details |
|---|---|
| Kubernetes | 1.26 or later |
| Helm | 3.8 or later |
| `kubectl` | Configured with cluster administrator access |
| Nodes | Linux, x86_64 (amd64), kernel 5.8 or later with BTF |
| Pod security | Privileged pods must be allowed in the installation namespace |
| Network port | 8080 must be free on every node |
| Storage | A default StorageClass for MongoDB (three 5 GiB volumes by default) |
| Cilium | Required only for traffic routing with `local` scope, with local redirect policies enabled |

**Supported platforms:** kind, k3s, kubeadm, minikube (kvm2 or docker driver), EKS, AKS and GKE Standard.

**Not supported:** platforms that do not allow privileged pods, such as GKE Autopilot and EKS Fargate.

> Clusters without Cilium still get metrics, autoscaling, scheduling, health monitoring and the console. Only `local`-scope routing policies need Cilium.

## Prepare the cluster

### Confirm the tools and the target cluster

```bash
kubectl config current-context
kubectl version
helm version
```

### Check the nodes

Each node must be `Ready`, use `amd64`, and run kernel 5.8 or later.

```bash
kubectl get nodes -o custom-columns='NAME:.metadata.name,ARCH:.status.nodeInfo.architecture,KERNEL:.status.nodeInfo.kernelVersion'
```

### Check for BTF

Run this on a node. The file must exist.

```bash
ls /sys/kernel/btf/vmlinux
```

### Check for a default StorageClass

One entry must be marked `(default)`.

```bash
kubectl get storageclass
```

### Create the namespace and allow privileged pods

```bash
kubectl create namespace ebpf-telemetry
kubectl label namespace ebpf-telemetry pod-security.kubernetes.io/enforce=privileged
```

## Install

Install a published release. Replace `<registry>` with the registry that hosts KernelEye releases.

```bash
helm install kerneleye oci://<registry>/charts/kerneleye \
  --version 0.1.0 \
  --namespace ebpf-telemetry
```

If Helm reports `403` or `not found`, that release is not available to you. Build the images yourself as described in [Installing from source](/docs/install-from-source/).

### Evaluation clusters

Add the following to run a single MongoDB instance without persistent storage. Data is lost when the MongoDB pod is removed.

```bash
  --set mongo.replicas=1 --set mongo.persistence.enabled=false
```

### External MongoDB

KernelEye can use your own MongoDB. It must be a replica set, because KernelEye watches the scaling rules with a change stream. Store the connection string in a Secret:

```bash
kubectl -n ebpf-telemetry create secret generic kerneleye-mongo-uri \
  --from-literal=uri='mongodb://USER:PASSWORD@HOST:27017/kerneleye?replicaSet=rs0&authSource=admin'
```

Then add both settings to the install command:

```bash
  --set mongo.enabled=false --set mongo.existingSecret.name=kerneleye-mongo-uri
```

You can set the URI directly with `mongo.externalUri` instead, but a Secret keeps the password out of your Helm values.

## Verify the installation

### Wait for each component

The daemon starts after MongoDB is ready, which takes one to two minutes on a new installation.

```bash
kubectl -n ebpf-telemetry rollout status statefulset/kerneleye-mongo --timeout=5m
kubectl -n ebpf-telemetry rollout status daemonset/ebpf-daemon --timeout=5m
kubectl -n ebpf-telemetry rollout status deployment/kerneleye-scheduler --timeout=5m
kubectl -n ebpf-telemetry rollout status deployment/kerneleye-ui --timeout=5m
```

Skip the first command if you use an external MongoDB.

### Confirm one daemon pod per node

The two counts must match.

```bash
kubectl get nodes --no-headers | wc -l
kubectl -n ebpf-telemetry get pods -l app.kubernetes.io/name=ebpf-daemon --no-headers | wc -l
```

The daemon tolerates every taint by default, so it also runs on control-plane nodes.

### Check the API

In one terminal:

```bash
kubectl -n ebpf-telemetry port-forward svc/ebpf-daemon 8080:8080
```

In another terminal. The response must be `OK`:

```bash
curl http://localhost:8080/health
```

## Open the console

```bash
kubectl -n ebpf-telemetry port-forward svc/kerneleye-ui 3000:80
```

Open `http://localhost:3000`. The status at the bottom of the navigation shows **Live** when metrics are arriving.

For permanent access, use an Ingress. Read [Security](/docs/security/) first, because the console has no login. Save the following as `kerneleye-values.yaml`:

```yaml
clusterName: production
ui:
  ingress:
    enabled: true
    className: nginx
    annotations:
      # Keeps live WebSocket connections open
      nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"
    hosts:
      - host: kerneleye.example.com
        paths:
          - path: /
            pathType: Prefix
```

Apply it with `helm upgrade`, using the same chart source as the installation:

```bash
helm upgrade kerneleye oci://<registry>/charts/kerneleye --version 0.1.0 \
  --namespace ebpf-telemetry --reuse-values -f kerneleye-values.yaml
```

You can also expose the console with `ui.service.type=NodePort` or `LoadBalancer`. The chart's install notes print the address for each option.

## Enable optional features

### Scheduler

Set the scheduler name in each workload that should use it. Other workloads are not affected.

```yaml
spec:
  template:
    spec:
      schedulerName: kerneleye-scheduler
```

See [Scheduling](/docs/scheduling/).

### Routing

Enable local redirect policies in an existing Cilium installation:

```bash
cilium config set enable-local-redirect-policy true
```

See [Traffic routing](/docs/traffic-routing/).

### Pod restart from the console

The chart does not grant permission to delete pods, so the *Down Pod* and *Restart Pod* actions are refused by default. To allow them in every namespace, apply:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: kerneleye-pod-restart
rules:
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["delete"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: kerneleye-pod-restart
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: kerneleye-pod-restart
subjects:
  - kind: ServiceAccount
    name: ebpf-daemon
    namespace: ebpf-telemetry
```

> Anyone who can open the console can then delete pods. To limit this to one namespace, use a `Role` and `RoleBinding` instead.

### Prometheus

The daemon exposes Prometheus metrics at `/metrics` on port 8080. The daemon pods carry the `prometheus.io/scrape`, `prometheus.io/port` and `prometheus.io/path` annotations, so an annotation-based Prometheus scrape configuration picks them up. See [Metrics](/docs/metrics/#prometheus).

## Next steps

- [Configuration](/docs/configuration/) lists every Helm value.
- [Security](/docs/security/) explains what to lock down before exposing KernelEye.
- [Troubleshooting](/docs/troubleshooting/) covers common installation problems.
