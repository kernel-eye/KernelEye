---
title: Upgrade and uninstall
description: Upgrade KernelEye, change its settings, roll back a release, and remove it with or without its data.
section: Operations
order: 1
---
## Upgrade

Always use the same chart source as the installation and keep your settings with `--reuse-values`.

### Published release

```bash
helm upgrade kerneleye oci://<registry>/charts/kerneleye \
  --version <new-version> --namespace ebpf-telemetry --reuse-values
```

### From source

Build and load the images with a **new tag**, then:

```bash
helm upgrade kerneleye ./charts/kerneleye --namespace ebpf-telemetry --reuse-values \
  --set daemon.image.tag=<new-tag> --set ui.image.tag=<new-tag>
```

See [Installing from source](/docs/install-from-source/) for the build steps.

### What happens during an upgrade

- The daemon DaemonSet rolls one node at a time (`maxUnavailable: 1`). While a node's daemon restarts, that node's metrics pause and its in-memory counters start again from zero.
- Scaling rules, routing policies and notification settings are kept in MongoDB and are not affected.
- Health thresholds set through `/api/metrics-config` are held in memory and return to their defaults.
- A new MongoDB init Job runs for each Helm revision. It initialises the replica set only if needed and adds any new members.

## Change settings

Put your changes in a values file and apply them:

```bash
helm upgrade kerneleye oci://<registry>/charts/kerneleye --version <version> \
  --namespace ebpf-telemetry --reuse-values -f kerneleye-values.yaml
```

See [Configuration](/docs/configuration/) for every value.

## Roll back

```bash
helm history kerneleye --namespace ebpf-telemetry
helm rollback kerneleye <revision> --namespace ebpf-telemetry
```

## Uninstall

```bash
helm uninstall kerneleye --namespace ebpf-telemetry
```

When the daemon stops, its eBPF programs are detached. Expire active routing policies before you uninstall if you want their redirects removed: a `CiliumLocalRedirectPolicy` or a changed Service selector stays in place after KernelEye is gone.

```bash
curl -X POST http://localhost:8080/api/policies/<name>/expire
```

### Delete the data

MongoDB volumes are kept so that data is not lost by accident. **The next command permanently deletes all stored rules, policies and settings:**

```bash
kubectl -n ebpf-telemetry delete pvc -l app.kubernetes.io/name=kerneleye-mongo
```

If the namespace contains nothing else, and you no longer need it:

```bash
kubectl delete namespace ebpf-telemetry
```

Deleting the namespace also removes the `ebpf-dnat-redirects` ConfigMap, if one was created.

If you applied the optional pod restart permission:

```bash
kubectl delete clusterrolebinding,clusterrole kerneleye-pod-restart
```

### Clean up after a removed scheduler

Workloads that set `schedulerName: kerneleye-scheduler` stay `Pending` once the scheduler is gone. Remove the field, or change it back to `default-scheduler`, before you uninstall or set `scheduler.enabled=false`.
