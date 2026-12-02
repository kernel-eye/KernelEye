---
title: eBPF programs
description: Every eBPF program KernelEye loads, the kernel hook it attaches to, what it measures and where it sends data.
section: Concepts
order: 3
---
The daemon embeds compiled eBPF objects and loads them when it starts. Each program attaches to a kernel hook, measures one kind of event, and hands results to the daemon through a ring buffer or a BPF map.

:::diagram node-view

## Programs that are loaded

The source files are in `ebpf/component-1-daemon/`.

| File | Program | Hook type and attach point | What it measures | Maps |
|---|---|---|---|---|
| `dns_latency.c` | `dns_start_probe` | kprobe `udp_sendmsg` | Start time of a UDP send to port 53 | `dns_start` (LRU hash, 10,240 entries, keyed by socket) |
| `dns_latency.c` | `dns_end_probe` | kprobe `__udp_enqueue_schedule_skb` | Reply queued to the same socket. Latency = reply time minus send time. Queries older than 10 s are discarded. | `dns_events` (ring buffer, 16 MB) |
| `rtt.c` | `tcp_v4_connect_probe` | kprobe `tcp_v4_connect` (falls back to `tcp_connect`) | Start of a TCP connect | `tcp_connect_start` (LRU hash, 10,240 entries, keyed by socket) |
| `rtt.c` | `tcp_finish_connect_probe` | kprobe `tcp_finish_connect` | Handshake complete. Connect latency = completion minus start. | `rtt_events` (ring buffer, 16 MB) |
| `tcp_metrics.c` | `tcp_rtt_estimator_probe` | kprobe `tcp_rtt_estimator` | Smoothed RTT and minimum RTT | `tcp_metrics_events` (ring buffer, 16 MB) |
| `tcp_metrics.c` | `tcp_retransmit_skb_probe` | kprobe `tcp_retransmit_skb` | Retransmissions | same |
| `tcp_metrics.c` | `tcp_enter_loss_probe` | kprobe `tcp_enter_loss` | Packet loss (loss recovery entered) | same |
| `tcp_metrics.c` | `tcp_cwnd_restart_probe` | kprobe `tcp_cwnd_restart` | Congestion window restarts | same |
| `tcp_metrics.c` | `tcp_set_state_probe` | kprobe `tcp_set_state` | TCP state transitions; feeds the connection tracker | same, plus `tcp_connections` (hash, 10,240 entries) |
| `tcp_metrics.c` | `tcp_v4_connect_start_probe` | kprobe `tcp_v4_connect` | Connection attempts, for handshake failure detection | same |
| `tcp_metrics.c` | `tcp_syn_retransmit_probe` | kprobe `tcp_syn_retransmit` | Bad handshakes (SYN retransmitted) | same |
| `tcp_metrics.c` | `tcp_close_probe` | kprobe `tcp_close` | Removes closed connections | `tcp_connections` |
| `sched_latency.c` | `trace_sched_wakeup` | tracepoint `sched/sched_wakeup` | Time a task became runnable | `wakeup_times` (hash, 10,240 entries, keyed by PID) |
| `sched_latency.c` | `trace_sched_wakeup_new` | tracepoint `sched/sched_wakeup_new` | Time a new task became runnable | same |
| `sched_latency.c` | `trace_sched_switch` | tracepoint `sched/sched_switch` | Run-queue delay (switch-in minus wake-up) and CPU time of the previous run | `sched_events` (ring buffer, 16 MB) |
| `disk_io.c` | `trace_block_rq_issue` | tracepoint `block/block_rq_issue` | Block request issued; queue depth | `io_start_map` (hash, 10,240), `queue_depth_map` (hash, 1,024) |
| `disk_io.c` | `trace_block_rq_complete` | tracepoint `block/block_rq_complete` | Block request completed; device latency | `disk_io_events` (ring buffer, 256 KB) |
| `disk_io.c` | `kprobe_vfs_read` / `kretprobe_vfs_read` | kprobe and kretprobe `vfs_read` | File read latency and bytes | `io_start_map`, `disk_io_events` |
| `disk_io.c` | `kprobe_vfs_write` / `kretprobe_vfs_write` | kprobe and kretprobe `vfs_write` | File write latency and bytes | same |
| `disk_io.c` | `kprobe_vfs_open` | kprobe `vfs_open` | File opens | `disk_io_events` |
| `disk_io.c` | `kprobe_filp_close` | kprobe `filp_close` | File closes | `disk_io_events` |
| `dnat_connect4.c` | `dnat_connect4` | cgroup `connect4` on the pod cgroup tree | Rewrites the destination IP and port of an IPv4 `connect()` when the destination is listed in the map | `dnat_map` (hash, 10,240 entries, written by the daemon) |

Every event carries the process ID. Network events also carry source and destination addresses. The daemon uses these to [attribute](/docs/metric-attribution/) the event to a pod and container.

### The connect-time redirect program

`dnat_connect4` is the one program that acts rather than observes. When a process in a pod calls `connect()` to an IPv4 address and port listed in `dnat_map`, the program replaces them with the target pod's IP and port before the connection is made. There is no proxy in the path and the client is not changed.

The daemon attaches it to the cgroup path in `EBPF_CGROUP_PATH` (the chart sets `/host/sys/fs/cgroup`). Without that variable it uses `/sys/fs/cgroup/kubepods.slice` if it exists, otherwise `/sys/fs/cgroup`. Each daemon keeps its local `dnat_map` in sync with the `ebpf-dnat-redirects` ConfigMap in the KernelEye namespace, so an entry written there applies on every node. Entries for `kube-system` services and the `kubernetes` API service are never applied. Check the program's state with `GET /api/dnat/status` and the active entries with `GET /api/dnat/entries`.

## Startup behaviour

If a program fails to load or attach, the daemon logs a warning and continues without that metric. The DNS latency program is required: the daemon exits if it cannot load or attach it.

Look for these lines in the daemon log:

```text
[Main] Loading eBPF programs...
[Loader] TCP Metrics: Attached 8 probes
[DiskIO] Total probes attached: 8
```

## Requirements

- Kernel 5.8 or later. Ring buffers need 5.8.
- BTF at `/sys/kernel/btf/vmlinux`. The programs use CO-RE (compile once, run everywhere) field access.
- x86_64. The build script can target arm64, but published images and the documented setup are amd64.
- A privileged container with `SYS_ADMIN`, `SYS_PTRACE`, `NET_ADMIN` and `BPF`.

## Sources that are not loaded

The source tree contains programs that the daemon does not load in this release:

| File | Status |
|---|---|
| `socket_count.c` | Compiled by the build script but not loaded. There is no `socket_count` metric yet. |
| `nat_conntrack.c` | Not compiled or loaded. NAT metadata is read from `/proc/net/nf_conntrack` instead. |
| `kernel_monitor.c` | Placeholder. |

`sched_latency.c` also defines a program for `sched/sched_stat_wait` that is not attached.

## Collectors that do not use eBPF

| Metric type | Source |
|---|---|
| `node_system` | `/proc/stat`, `/proc/meminfo`, `/proc/loadavg` |
| `nat_metadata` | `/proc/net/stat/nf_conntrack`, `/proc/net/nf_conntrack` (or `/proc/net/ip_conntrack`) |
| `service_health` | Kubernetes API (Services and their endpoints) |
| `packet_distribution` | Registered, but nothing feeds it in this release, so it reports zeros |
