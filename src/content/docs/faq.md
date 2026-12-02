---
title: FAQ
description: Answers to common questions about how KernelEye works, what it needs and what it changes.
section: Reference
order: 4
---
## Do I need to change my applications?

No. KernelEye measures traffic, scheduling and disk activity in the kernel. There is no SDK, sidecar or restart. The only optional change is setting `schedulerName: kerneleye-scheduler` on workloads you want the KernelEye scheduler to place.

## How much overhead does it add?

The eBPF programs run inside the kernel and pass events through ring buffers, with no extra network hop. The daemon's default resources are a request of 100m CPU and 128 MiB of memory, with a limit of 500m CPU and 512 MiB, per node. Measure it on your own workload before production.

## Does it work without Cilium?

Yes. Metrics, autoscaling, scheduling, health monitoring, notifications and the console work on any supported CNI. Only routing policies with `local` scope need Cilium with local redirect policies enabled. `cluster` scope works without it.

## Which kernels and architectures are supported?

Linux on x86_64 with kernel 5.8 or later and BTF (`/sys/kernel/btf/vmlinux`). Supported platforms are kind, k3s, kubeadm, minikube (kvm2 or docker driver), EKS, AKS and GKE Standard. Platforms that do not allow privileged pods, such as GKE Autopilot and EKS Fargate, are not supported.

## Can I install it twice in one cluster?

No. The daemon uses the host network on port 8080, and resource names are fixed. Only one installation per cluster is possible.

## Can I change the daemon port?

Not in this release. The daemon listens on 8080 and daemons reach each other on 8080. Keep `daemon.port` at `8080`.

## Where are metrics stored? Is there history?

Metrics live in each daemon's memory as lifetime counters since the daemon started. KernelEye does not store metric history. For history, scrape `/metrics` with Prometheus or read the JSON API from your own tooling. MongoDB stores only rules, policies and settings.

## What happens when a daemon restarts?

Its counters start from zero, and the health thresholds set through `/api/metrics-config` return to their defaults. Rules, policies and notification settings are kept in MongoDB. Other nodes keep working; the restarted node rejoins within seconds.

## Why does the same alert arrive twice?

Every daemon runs the Notification extension and can see every node's metrics, so more than one daemon can send the same alert. Each alert is repeated at most once every 5 minutes per daemon.

## Can KernelEye and a HorizontalPodAutoscaler manage the same Deployment?

They do not coordinate, so they would fight over the replica count. Use one or the other per Deployment.

## Does the KernelEye scheduler respect taints, affinity and resource requests?

No. It filters on readiness, cordoning and node pressure conditions, then scores on metrics. Use it for workloads that can run on any Ready node. See [Scheduling](/docs/scheduling/#limits).

## How is a pod's traffic redirected without a proxy?

`local`-scope policies create a Cilium local redirect policy, which Cilium enforces in its own eBPF datapath. `cluster`-scope policies point the Service at the chosen pod. KernelEye also loads a cgroup `connect4` program that can rewrite connection destinations inside the kernel, driven by the `ebpf-dnat-redirects` ConfigMap; routing policies do not write to it in this release. See [Traffic routing](/docs/traffic-routing/).

## Are the eBPF pod actions real?

Not yet. `traffic_control`, `connection_reset`, `priority_boost`, `drain_connections`, `block_traffic` and `trace_enable` are a preview: the API describes the action but changes nothing. See [Topology](/docs/topology/#ebpf-pod-actions-preview).

## Is there authentication?

No. Neither the console nor the API has a login. Keep them private or put them behind an authenticating proxy. See [Security](/docs/security/).

## Can I add my own features?

Yes, as extensions built on the SPI. See [SPI and extensions](/docs/spi-extensions/).

## What license is KernelEye under?

The MIT License.

## How do I report a bug?

Open an issue in the KernelEye GitHub repository. Include the Kubernetes version, the node kernel version, the output of `helm list -n ebpf-telemetry`, and the daemon log.
