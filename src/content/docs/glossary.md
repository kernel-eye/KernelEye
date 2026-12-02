---
title: Glossary
description: Short definitions of the terms used in the KernelEye documentation.
section: Reference
order: 3
---
| Term | Meaning |
|---|---|
| **Attribution** | Linking a kernel event to the node, pod and container it came from, using the process ID or source IP. See [Metric attribution](/docs/metric-attribution/). |
| **BTF** | BPF Type Format. Type information the kernel publishes at `/sys/kernel/btf/vmlinux`. KernelEye's eBPF programs need it to run on different kernel versions. |
| **Best pod** | A routing strategy that ranks candidate pods by live metrics and sends traffic to the best one. |
| **Breach hold** | How long a scaling condition must hold before KernelEye acts: 10 seconds. |
| **cgroup `connect4`** | A kernel hook that runs when a process in a cgroup calls `connect()` on an IPv4 socket. KernelEye uses it to rewrite connection destinations. |
| **Claim** | An atomic update in MongoDB that lets exactly one daemon act on a scaling rule or automatic routing policy. A claim blocks the others for 30 seconds. |
| **Cluster scope** | A routing policy scope that redirects by changing the Service selector. Does not need Cilium. |
| **CO-RE** | Compile once, run everywhere. Lets one compiled eBPF program read kernel structures on different kernel versions, using BTF. |
| **Collector** | The part of the daemon that turns one kind of kernel event, or one `/proc` source, into a metric type. |
| **Console** | The KernelEye web interface (`kerneleye-ui`). |
| **Connect latency** | Time from `connect()` to TCP handshake completion. Reported as the `rtt` metric. |
| **Current value** | A pod's average over the events since the previous reading. Used by autoscaling and routing. A pod with no new events for 20 seconds has no current value. |
| **Daemon** | The KernelEye agent that runs on every node (`ebpf-daemon`). |
| **eBPF** | A Linux kernel technology that runs small, verified programs at kernel hooks without changing the kernel or applications. |
| **Extension** | A plugin that implements the SPI, such as the Notification extension. |
| **Federation** | The console page for multi-node coordination messages. |
| **Health score** | A 0 to 100 score for a pod or node, from its Kubernetes status and metrics. |
| **kprobe / kretprobe** | Kernel hooks at the entry and return of a kernel function. |
| **Local redirect policy** | A Cilium resource (`CiliumLocalRedirectPolicy`) that sends a service's traffic to pods on the same node. Used by `local`-scope routing policies. |
| **Local scope** | The default routing policy scope. Measures pods on the evaluating node and redirects with a Cilium local redirect policy. |
| **Monitored pods** | Pods whose names contain a routing policy's `monitor_pod_contains`, whose average is compared with the threshold. |
| **Peer** | Another node's KernelEye daemon. |
| **Ring buffer** | A BPF map that passes events from kernel programs to the daemon in order and with low overhead. Needs kernel 5.8. |
| **Run-queue delay** | Time a task waits after becoming runnable before it gets a CPU. Reported by `sched_latency`. |
| **Scaling rule** | A rule that scales a Deployment when a metric crosses a threshold. See [Autoscaling](/docs/autoscaling/). |
| **Sidecar-less** | KernelEye needs no extra container in your pods. One daemon per node observes every pod. |
| **SPI** | Service Provider Interface. The contract every KernelEye extension implements. See [SPI and extensions](/docs/spi-extensions/). |
| **Smoothed RTT** | The kernel's running estimate of a TCP connection's round-trip time. Reported in `tcp_metrics`. |
| **Starvation** | A run that waited more than 10 ms for a CPU. Counted in `cpu_starvation_count`. |
| **Tracepoint** | A stable, named hook in the kernel, such as `sched/sched_switch`. |
| **TTL** | Time to live. How long a routing redirect stays before KernelEye removes it. |
| **Verifier** | The kernel component that checks every eBPF program is safe before it runs. |
| **Winner label** | The label (default `redirect-winner=yes`) KernelEye puts on the pod chosen by the best-pod strategy. |
