---
title: kubectl cheatsheet
description: The kubectl, helm and curl commands you will use most often to run KernelEye.
section: Operations
order: 4
---
All commands assume KernelEye is installed in the `ebpf-telemetry` namespace. To avoid typing it each time:

```bash
kubectl config set-context --current --namespace=ebpf-telemetry
```

## Status

```bash
# Everything KernelEye runs
kubectl -n ebpf-telemetry get pods -o wide

# Rollout status of each component
kubectl -n ebpf-telemetry rollout status daemonset/ebpf-daemon
kubectl -n ebpf-telemetry rollout status deployment/kerneleye-scheduler
kubectl -n ebpf-telemetry rollout status deployment/kerneleye-ui
kubectl -n ebpf-telemetry rollout status statefulset/kerneleye-mongo

# One daemon per node?
kubectl get nodes --no-headers | wc -l
kubectl -n ebpf-telemetry get pods -l app.kubernetes.io/name=ebpf-daemon --no-headers | wc -l

# Recent events
kubectl -n ebpf-telemetry get events --sort-by=.lastTimestamp

# Installed release
helm list -n ebpf-telemetry
```

## Nodes

```bash
# Architecture and kernel of every node
kubectl get nodes -o custom-columns='NAME:.metadata.name,ARCH:.status.nodeInfo.architecture,KERNEL:.status.nodeInfo.kernelVersion'

# Node IPs (the addresses daemons use to reach each other)
kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.addresses[?(@.type=="InternalIP")].address}{"\n"}{end}'
```

## Logs

```bash
kubectl -n ebpf-telemetry logs -l app=ebpf-daemon -f --tail=200
kubectl -n ebpf-telemetry logs <ebpf-daemon-pod> -c wait-for-mongo
kubectl -n ebpf-telemetry logs deployment/kerneleye-scheduler -f
kubectl -n ebpf-telemetry logs deployment/kerneleye-ui
```

## Access

```bash
# Console at http://localhost:3000
kubectl -n ebpf-telemetry port-forward svc/kerneleye-ui 3000:80

# API at http://localhost:8080 (one daemon, chosen by the Service)
kubectl -n ebpf-telemetry port-forward svc/ebpf-daemon 8080:8080

# API of a specific node's daemon
kubectl -n ebpf-telemetry port-forward pod/<ebpf-daemon-pod> 8080:8080
```

## Restart

```bash
kubectl -n ebpf-telemetry rollout restart daemonset/ebpf-daemon
kubectl -n ebpf-telemetry rollout restart deployment/kerneleye-scheduler
kubectl -n ebpf-telemetry rollout restart deployment/kerneleye-ui
```

Restarting the daemon resets in-memory metrics and health thresholds. Rules, policies and notification settings are kept.

## API quick checks

Run after forwarding the API to `localhost:8080`.

```bash
curl http://localhost:8080/health
curl "http://localhost:8080/api/metrics?level=pod"
curl http://localhost:8080/api/cluster/node-health
curl http://localhost:8080/api/comm/stats
curl http://localhost:8080/api/scaling/rules
curl http://localhost:8080/api/scaling/metrics/latest
curl http://localhost:8080/api/policies
curl http://localhost:8080/api/dnat/status
curl http://localhost:8080/metrics
```

## Routing objects

```bash
# Redirects created by local-scope policies
kubectl get ciliumlocalredirectpolicies -A

# Pods currently labelled as the winner
kubectl get pods -A -l redirect-winner=yes

# Is a Service currently redirected by a cluster-scope policy?
kubectl -n <namespace> describe svc <service> | grep ebpf-daemon/

# Connect-time redirect entries shared with every node
kubectl -n ebpf-telemetry get configmap ebpf-dnat-redirects -o yaml

# Cilium local redirect policies enabled?
kubectl api-resources | grep -i localredirect
```

## Scaling and scheduling

```bash
# Watch a Deployment scale
kubectl get deploy -n <namespace> <deployment> -w

# Which pods use the KernelEye scheduler
kubectl get pods -A -o jsonpath='{range .items[?(@.spec.schedulerName=="kerneleye-scheduler")]}{.metadata.namespace}/{.metadata.name}{"\t"}{.spec.nodeName}{"\n"}{end}'
```

## MongoDB

```bash
kubectl -n ebpf-telemetry get pvc
kubectl -n ebpf-telemetry exec -it kerneleye-mongo-0 -- mongosh kerneleye
```

## Test traffic

```bash
# One DNS query from a throwaway pod
kubectl run -it --rm debug --image=busybox --restart=Never -- nslookup kubernetes.default
```
