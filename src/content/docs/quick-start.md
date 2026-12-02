---
title: Quick start
description: Install KernelEye on a test cluster, open the console and read your first pod-level metrics.
section: Getting started
order: 2
---
This guide installs KernelEye on a test cluster with a single MongoDB instance and no persistent storage. It takes about ten minutes. For a production installation, follow [Installing with Helm](/docs/install-helm/) instead.

> Before you start, check that your nodes meet the [requirements](/docs/install-helm/#requirements): Linux on x86_64, kernel 5.8 or later with BTF, and privileged pods allowed.

## 1. Create the namespace

The daemon loads eBPF programs, so its namespace must allow privileged pods.

```bash
kubectl create namespace ebpf-telemetry
kubectl label namespace ebpf-telemetry pod-security.kubernetes.io/enforce=privileged
```

## 2. Install the chart

Replace `<registry>` with the registry that hosts KernelEye releases. If you cannot pull a published release, build the images yourself as described in [Installing from source](/docs/install-from-source/).

```bash
helm install kerneleye oci://<registry>/charts/kerneleye \
  --version 0.1.0 \
  --namespace ebpf-telemetry \
  --set mongo.replicas=1 --set mongo.persistence.enabled=false
```

The last line runs one MongoDB member without a volume. Data is lost when that pod is removed, which is fine for a trial.

## 3. Wait for the pods

The daemon waits for MongoDB first. On a new installation this takes one to two minutes.

```bash
kubectl -n ebpf-telemetry get pods -w
```

Every pod should reach `Running`, with one `ebpf-daemon` pod per node.

## 4. Open the console

```bash
kubectl -n ebpf-telemetry port-forward svc/kerneleye-ui 3000:80
```

Open `http://localhost:3000`. The status at the bottom of the navigation shows **Live** when metrics are arriving.

## 5. Generate some traffic

KernelEye measures real traffic, so a quiet cluster shows few numbers. Run a pod that makes a DNS query:

```bash
kubectl run -it --rm debug --image=busybox --restart=Never -- nslookup kubernetes.default
```

Your existing workloads produce traffic on their own and appear on the **Dashboard** without any changes.

## 6. Call the API

In a second terminal, forward the daemon API:

```bash
kubectl -n ebpf-telemetry port-forward svc/ebpf-daemon 8080:8080
```

Check that it responds, then read pod-level DNS latency:

```bash
curl http://localhost:8080/health
curl "http://localhost:8080/api/metrics?type=dns_latency&level=pod"
```

`/health` returns `OK`. The metrics response lists each pod as `namespace/pod` with `total_events`, `avg_latency_ns`, `min_latency_ns`, `max_latency_ns` and `last_latency_ns`. See [Metrics](/docs/metrics/) for every metric type.

## 7. Try a scaling rule

Create a rule that adds one replica to a Deployment when its average DNS latency stays above 50 ms (50,000,000 ns). Replace the namespace and Deployment name with one of yours.

```bash
curl -X POST http://localhost:8080/api/scaling/rules \
  -H 'Content-Type: application/json' \
  -d '{
    "namespace": "default",
    "deployment": "my-app",
    "metric": "dns_latency",
    "operator": ">",
    "threshold": 50000000,
    "action": "scale_up",
    "step": 1,
    "minReplicas": 1,
    "maxReplicas": 5,
    "enabled": true
  }'
```

The rule appears on the console's **Scaling** page. See [Autoscaling](/docs/autoscaling/) for how rules are evaluated.

## Next steps

- [Installing with Helm](/docs/install-helm/) for a production installation with persistent MongoDB and an Ingress.
- [Traffic routing](/docs/traffic-routing/) to steer traffic away from slow pods.
- [Scheduling](/docs/scheduling/) to place pods with the metrics-aware scheduler.
- [Upgrade and uninstall](/docs/upgrade-uninstall/) to remove the trial installation.
