---
title: Installing from source
description: Build the KernelEye images yourself and install the chart from the source tree, or run the daemon directly for development.
section: Getting started
order: 4
---
Build from source when you are evaluating local changes, or when your cluster cannot pull a published release. The result is the same Helm installation described in [Installing with Helm](/docs/install-helm/), using images you built.

Complete the [cluster preparation steps](/docs/install-helm/#prepare-the-cluster) first.

## Build requirements

Building requires Git, Docker, and the eBPF toolchain on an x86_64 Linux machine.

On Ubuntu or Debian:

```bash
sudo apt-get update
sudo apt-get install -y git clang llvm libbpf-dev linux-libc-dev
```

`bpftool` is optional. The build script uses it to generate `vmlinux.h` from the running kernel's BTF when that header is missing.

## 1. Get the source

Replace `<kerneleye-repository-url>` with the address of the KernelEye repository.

```bash
git clone <kerneleye-repository-url> kerneleye
cd kerneleye
```

## 2. Build the images

```bash
./scripts/build-ebpf.sh
docker build -t kerneleye-daemon:0.1.0 daemon
docker build -t kerneleye-ui:0.1.0 frontend
```

`build-ebpf.sh` compiles the eBPF programs in `ebpf/component-1-daemon/` with clang and copies the objects to `daemon/pkg/loader/bpf/`. The daemon embeds them at build time, so run the script before every daemon image build.

The daemon image contains two binaries: `ebpf-daemon` and `kerneleye-scheduler`. The scheduler Deployment uses the daemon image unless you set `scheduler.image.repository`.

## 3. Make the images available to the cluster

For kind, replace `<cluster-name>` with the name shown by `kind get clusters`:

```bash
kind load docker-image kerneleye-daemon:0.1.0 kerneleye-ui:0.1.0 --name <cluster-name>
```

For any other cluster, push the images to a registry that it can reach:

```bash
export REGISTRY=registry.example.com/kerneleye
docker tag kerneleye-daemon:0.1.0 $REGISTRY/kerneleye-daemon:0.1.0
docker tag kerneleye-ui:0.1.0 $REGISTRY/kerneleye-ui:0.1.0
docker push $REGISTRY/kerneleye-daemon:0.1.0
docker push $REGISTRY/kerneleye-ui:0.1.0
```

## 4. Install the chart

For kind:

```bash
helm install kerneleye ./charts/kerneleye --namespace ebpf-telemetry \
  --set daemon.image.repository=kerneleye-daemon --set daemon.image.tag=0.1.0 \
  --set ui.image.repository=kerneleye-ui --set ui.image.tag=0.1.0
```

For a registry:

```bash
helm install kerneleye ./charts/kerneleye --namespace ebpf-telemetry \
  --set daemon.image.repository=$REGISTRY/kerneleye-daemon --set daemon.image.tag=0.1.0 \
  --set ui.image.repository=$REGISTRY/kerneleye-ui --set ui.image.tag=0.1.0
```

For an evaluation cluster, add `--set mongo.replicas=1 --set mongo.persistence.enabled=false`.

Then follow [Verify the installation](/docs/install-helm/#verify-the-installation).

> If `kind create cluster` fails with `could not find a log line`, raise the host's inotify limits with `sudo sysctl fs.inotify.max_user_instances=512 fs.inotify.max_user_watches=524288`, then try again.

## Upgrading a source installation

Build and load the images with a **new tag**, then:

```bash
helm upgrade kerneleye ./charts/kerneleye --namespace ebpf-telemetry --reuse-values \
  --set daemon.image.tag=<new-tag> --set ui.image.tag=<new-tag>
```

Reusing a tag that is already on the nodes can leave old images running, because the default pull policy is `IfNotPresent`.

## Running the daemon directly (development)

For development you can run the daemon as a process on a Linux host. It needs root to load eBPF programs.

```bash
make build-ebpf
make build-daemon
sudo ./daemon/ebpf-daemon
```

The daemon reads a `.env` file from its working directory and from the parent directory, if present. Values already set in the environment take precedence. Outside a cluster it uses `KUBECONFIG` or `~/.kube/config` to reach the Kubernetes API. See [Environment variables](/docs/environment-variables/) for the settings you may need, such as `NODE_NAME` and `MONGO_URI`.

The API listens on port 8080.

### Running the console in development mode

```bash
cd frontend
npm install
npm run dev
```

The development server prints its address, usually `http://localhost:5173`. Forward the daemon API to `localhost:8080` so the console can reach it:

```bash
kubectl -n ebpf-telemetry port-forward svc/ebpf-daemon 8080:8080
```

> Do not run the Helm installation alongside the older development manifests and scripts in `k8s/` and `scripts/` on the same cluster. Both create an `ebpf-daemon` DaemonSet on host port 8080 and a ClusterRole with the same name.

## Useful Makefile targets

| Target | What it does |
|---|---|
| `make build-ebpf` | Compiles the eBPF programs (runs `scripts/build-ebpf.sh`) |
| `make build-daemon` | Builds the `daemon/ebpf-daemon` binary |
| `make build` | Both of the above |
| `make run-daemon` | Builds, then runs the daemon with `sudo` |
| `make port-forward` | Forwards `svc/ebpf-daemon` to `localhost:8080` |
| `make logs-daemon` | Follows the daemon logs |
| `make help` | Lists every target |
