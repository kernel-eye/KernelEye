import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/CodeBlock";
import { Icon } from "@/components/Icon";
import { contactLink, install, repoFile } from "@/lib/site";

export const metadata: Metadata = {
  title: "Installation Guide",
  description:
    "Install KernelEye on Kubernetes with Helm: requirements, cluster preparation, installation, verification, configuration, upgrades and troubleshooting.",
};

const NS = "ebpf-telemetry";

const toc = [
  { id: "what-is-installed", label: "What is installed" },
  { id: "requirements", label: "Requirements" },
  { id: "prepare", label: "Prepare the cluster" },
  { id: "install", label: "Install" },
  { id: "verify", label: "Verify the installation" },
  { id: "console", label: "Open the console" },
  { id: "configure", label: "Configure" },
  { id: "optional", label: "Enable optional features" },
  { id: "upgrade", label: "Upgrade and roll back" },
  { id: "uninstall", label: "Uninstall" },
  { id: "security", label: "Security" },
  { id: "troubleshooting", label: "Troubleshooting" },
];

const components = [
  { name: "eBPF daemon", resource: "DaemonSet ebpf-daemon", purpose: "Collects kernel metrics on every node. Serves the API, routing and scaling." },
  { name: "Scheduler", resource: "Deployment kerneleye-scheduler", purpose: "Places pods using live metrics. Used only by workloads that select it." },
  { name: "Console", resource: "Deployment kerneleye-ui", purpose: "Web interface. Forwards API requests to the daemon." },
  { name: "MongoDB", resource: "StatefulSet kerneleye-mongo", purpose: "Stores scaling rules, routing policies and notification settings. An external MongoDB can be used instead." },
];

const requirements = [
  { name: "Kubernetes", detail: "1.26 or later" },
  { name: "Helm", detail: "3.8 or later" },
  { name: "kubectl", detail: "Configured with cluster administrator access" },
  { name: "Nodes", detail: "Linux, x86_64 (amd64), kernel 5.8 or later with BTF" },
  { name: "Pod security", detail: "Privileged pods must be allowed in the installation namespace" },
  { name: "Network port", detail: "8080 must be free on every node. It can be changed with daemon.port." },
  { name: "Storage", detail: "A default StorageClass for MongoDB (three 5 GiB volumes by default)" },
  { name: "Cilium", detail: "Required only for routing, with localRedirectPolicy enabled" },
];

const settings = [
  { key: "clusterName", def: "empty", desc: "Name shown in the console" },
  { key: "daemon.port", def: "8080", desc: "Port the daemon uses on each node" },
  { key: "daemon.verboseLogs", def: "false", desc: "Logs every event. For debugging only." },
  { key: "daemon.nodeSelector", def: "{}", desc: "Limits the nodes that run the daemon" },
  { key: "scheduler.enabled", def: "true", desc: "Installs the scheduler" },
  { key: "ui.enabled", def: "true", desc: "Installs the console" },
  { key: "ui.service.type", def: "ClusterIP", desc: "ClusterIP, NodePort or LoadBalancer" },
  { key: "ui.ingress.enabled", def: "false", desc: "Creates an Ingress for the console" },
  { key: "mongo.enabled", def: "true", desc: "Installs MongoDB" },
  { key: "mongo.replicas", def: "3", desc: "Number of MongoDB members" },
  { key: "mongo.persistence.size", def: "5Gi", desc: "Storage for each member" },
  { key: "mongo.persistence.storageClass", def: "cluster default", desc: "StorageClass for MongoDB" },
];

const security = [
  {
    icon: "shield",
    title: "Privileged access",
    body: "The daemon runs as a privileged pod on the host network and process namespaces, because it loads eBPF programs. Install it in a dedicated namespace and restrict access to that namespace.",
  },
  {
    icon: "lock",
    title: "No authentication",
    body: "Neither the console nor the API has a login. Users who can reach them can view cluster data and change scaling rules and routing policies. Do not expose them to the internet without an authenticating proxy.",
  },
  {
    icon: "network",
    title: "Node port",
    body: "The daemon listens on port 8080 of every node. Restrict that port to trusted networks with a firewall.",
  },
  {
    icon: "database",
    title: "Bundled MongoDB",
    body: "For production, consider an external MongoDB with authentication enabled.",
  },
] as const;

const troubleshooting = [
  { symptom: "Daemon pods are not created; events show violates PodSecurity", fix: "The namespace does not allow privileged pods. Repeat step 3.5." },
  { symptom: "Daemon stays in Init:0/1", fix: `It is waiting for MongoDB. Check kubectl -n ${NS} get pvc. A Pending volume usually means there is no default StorageClass.` },
  { symptom: "Daemon is Pending with didn't have free ports", fix: "Port 8080 is in use on the node. Set daemon.port to a free port." },
  { symptom: "Daemon is in CrashLoopBackOff and the log mentions BTF", fix: "The node kernel does not meet the requirements in section 2." },
  { symptom: "exec format error", fix: "The node is not x86_64. Set daemon.nodeSelector to kubernetes.io/arch: amd64." },
  { symptom: "ImagePullBackOff", fix: "The cluster cannot reach the images. Repeat step 4 of Option B, or check registry access." },
  { symptom: "Scheduler stays in Init:0/1", fix: "It is waiting for the daemon API. Confirm that the daemon pods are ready." },
  { symptom: "Console opens but shows no data", fix: `Run kubectl -n ${NS} get endpoints ebpf-daemon. At least one address must be listed.` },
  { symptom: "Restarting a pod from the console fails", fix: "See Pod restart from the console in section 8." },
  { symptom: "Routing reports an error for ciliumlocalredirectpolicies", fix: "Cilium is not installed, or local redirect policies are disabled. See section 8." },
  { symptom: "kind create cluster fails with could not find a log line", fix: "Run sudo sysctl fs.inotify.max_user_instances=512 fs.inotify.max_user_watches=524288, then try again." },
];

const helmSet = (repo: string) => `helm install kerneleye ./charts/kerneleye --namespace ${NS} \\
  --set daemon.image.repository=${repo}kerneleye-daemon --set daemon.image.tag=0.1.0 \\
  --set ui.image.repository=${repo}kerneleye-ui --set ui.image.tag=0.1.0`;

const podRestartRbac = `apiVersion: rbac.authorization.k8s.io/v1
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
    namespace: ${NS}`;

const ingressValues = `clusterName: production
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
            pathType: Prefix`;

function Section({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="guide-section">
      <h2>
        <span className="guide-num">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Step({ n, title, children }: { n: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="guide-step">
      <h3>
        <span className="guide-step-num">{n}</span> {title}
      </h3>
      {children}
    </div>
  );
}

export default function InstallationGuide() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <div className="breadcrumb">
            <Link href="/">Home</Link> / Installation guide
          </div>
          <span className="kicker">Installation guide</span>
          <h1>Install KernelEye on your cluster</h1>
          <p>
            KernelEye provides real-time Kubernetes metrics collection and runtime-aware orchestration using eBPF.
            It runs without sidecars and needs no changes to your applications. This guide is for cluster
            administrators and covers a Helm installation from start to finish.
          </p>
          <div className="guide-meta">
            <span className="chip">
              <Icon name="clock" size={15} /> 10–15 minutes
            </span>
            <span className="chip">
              <Icon name="package" size={15} /> Helm 3.8+
            </span>
            <span className="chip">
              <Icon name="server" size={15} /> Kubernetes 1.26+
            </span>
          </div>
        </div>
      </section>

      <div className="container guide">
        <aside className="guide-toc" aria-label="Contents">
          <p className="guide-toc-title">Contents</p>
          <ol>
            {toc.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`}>{t.label}</a>
              </li>
            ))}
          </ol>
        </aside>

        <article className="guide-body">
          <Section id="what-is-installed" n={1} title="What is installed">
            <div className="guide-table-wrap">
              <table className="guide-table">
                <thead>
                  <tr>
                    <th>Component</th>
                    <th>Kubernetes resource</th>
                    <th>Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  {components.map((c) => (
                    <tr key={c.name}>
                      <td>
                        <strong>{c.name}</strong>
                      </td>
                      <td>
                        <code>{c.resource}</code>
                      </td>
                      <td>{c.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="requirements" n={2} title="Requirements">
            <div className="guide-table-wrap">
              <table className="guide-table">
                <tbody>
                  {requirements.map((r) => (
                    <tr key={r.name}>
                      <th scope="row">{r.name}</th>
                      <td>{r.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              <strong>Supported platforms:</strong> kind, k3s, kubeadm, minikube (kvm2 or docker driver), EKS, AKS and
              GKE Standard.
            </p>
            <p>
              <strong>Not supported:</strong> platforms that do not allow privileged pods, such as GKE Autopilot and EKS
              Fargate.
            </p>
          </Section>

          <Section id="prepare" n={3} title="Prepare the cluster">
            <Step n="3.1" title="Confirm the tool versions and the target cluster">
              <CodeBlock lang="bash" code={`kubectl config current-context\nkubectl version\nhelm version`} />
            </Step>
            <Step n="3.2" title="Check the nodes">
              <p>Each node must be Ready, use amd64, and run kernel 5.8 or later.</p>
              <CodeBlock
                lang="bash"
                code={`kubectl get nodes -o custom-columns='NAME:.metadata.name,ARCH:.status.nodeInfo.architecture,KERNEL:.status.nodeInfo.kernelVersion'`}
              />
            </Step>
            <Step n="3.3" title="Check for BTF">
              <p>Run this on a node. The file must exist.</p>
              <CodeBlock lang="bash" code="ls /sys/kernel/btf/vmlinux" />
            </Step>
            <Step n="3.4" title="Check for a default StorageClass">
              <p>
                One entry must be marked <code>(default)</code>.
              </p>
              <CodeBlock lang="bash" code="kubectl get storageclass" />
            </Step>
            <Step n="3.5" title="Create the namespace and allow privileged pods">
              <CodeBlock
                lang="bash"
                code={`kubectl create namespace ${NS}\nkubectl label namespace ${NS} pod-security.kubernetes.io/enforce=privileged`}
              />
            </Step>
          </Section>

          <Section id="install" n={4} title="Install">
            <p>
              Choose <strong>one</strong> option.
            </p>
            <div className="grid-2 guide-options">
              <a href="#option-a" className="card">
                <h3>A. Published release</h3>
                <p>A release is available from the container registry.</p>
              </a>
              <a href="#option-b" className="card">
                <h3>B. From source</h3>
                <p>You are evaluating local changes, or the registry is not accessible.</p>
              </a>
            </div>

            <h3 id="option-a" className="guide-sub">Option A: published release</h3>
            <CodeBlock
              lang="bash"
              code={`helm install kerneleye ${install.chart} \\\n  --version 0.1.0 \\\n  --namespace ${NS}`}
            />
            <p>
              If Helm reports <code>403</code> or <code>not found</code>, that release is not publicly available. Use
              Option B.
            </p>

            <h3 id="option-b" className="guide-sub">Option B: from source</h3>
            <p>Building requires Git, Docker, and the eBPF toolchain on an x86_64 Linux machine.</p>
            <Step n="1" title="Install the toolchain (Ubuntu or Debian)">
              <CodeBlock
                lang="bash"
                code={`sudo apt-get update\nsudo apt-get install -y git clang llvm libbpf-dev linux-libc-dev`}
              />
            </Step>
            <Step n="2" title="Get the source">
              <CodeBlock lang="bash" code={`git clone ${install.source} ${install.sourceDir}\ncd ${install.sourceDir}`} />
            </Step>
            <Step n="3" title="Build the images">
              <CodeBlock
                lang="bash"
                code={`./scripts/build-ebpf.sh\ndocker build -t kerneleye-daemon:0.1.0 daemon\ndocker build -t kerneleye-ui:0.1.0 frontend`}
              />
            </Step>
            <Step n="4" title="Make the images available to the cluster">
              <p>
                For kind, replace <code>&lt;cluster-name&gt;</code> with the name shown by <code>kind get clusters</code>:
              </p>
              <CodeBlock
                lang="bash"
                code="kind load docker-image kerneleye-daemon:0.1.0 kerneleye-ui:0.1.0 --name <cluster-name>"
              />
              <p>For any other cluster, push the images to a registry that it can reach:</p>
              <CodeBlock
                lang="bash"
                code={`export REGISTRY=registry.example.com/kerneleye
docker tag kerneleye-daemon:0.1.0 $REGISTRY/kerneleye-daemon:0.1.0
docker tag kerneleye-ui:0.1.0 $REGISTRY/kerneleye-ui:0.1.0
docker push $REGISTRY/kerneleye-daemon:0.1.0
docker push $REGISTRY/kerneleye-ui:0.1.0`}
              />
            </Step>
            <Step n="5" title="Install the chart">
              <p>For kind:</p>
              <CodeBlock lang="bash" code={helmSet("")} />
              <p>For a registry:</p>
              <CodeBlock lang="bash" code={helmSet("$REGISTRY/")} />
            </Step>
            <div className="callout">
              <strong>Evaluation clusters:</strong> add the following to either option to run a single MongoDB
              instance without persistent storage. Data is lost when the MongoDB pod is removed.
            </div>
            <CodeBlock lang="bash" code="  --set mongo.replicas=1 --set mongo.persistence.enabled=false" />
          </Section>

          <Section id="verify" n={5} title="Verify the installation">
            <Step n="5.1" title="Wait for each component">
              <p>The daemon starts after MongoDB is ready, which takes one to two minutes on a new installation.</p>
              <CodeBlock
                lang="bash"
                code={`kubectl -n ${NS} rollout status statefulset/kerneleye-mongo --timeout=5m
kubectl -n ${NS} rollout status daemonset/ebpf-daemon --timeout=5m
kubectl -n ${NS} rollout status deployment/kerneleye-scheduler --timeout=5m
kubectl -n ${NS} rollout status deployment/kerneleye-ui --timeout=5m`}
              />
              <p>Skip the first command if you use an external MongoDB.</p>
            </Step>
            <Step n="5.2" title="Confirm one daemon pod per node">
              <p>The two counts must match.</p>
              <CodeBlock
                lang="bash"
                code={`kubectl get nodes --no-headers | wc -l
kubectl -n ${NS} get pods -l app.kubernetes.io/name=ebpf-daemon --no-headers | wc -l`}
              />
            </Step>
            <Step n="5.3" title="Check the API">
              <p>In one terminal:</p>
              <CodeBlock lang="bash" code={`kubectl -n ${NS} port-forward svc/ebpf-daemon 8080:8080`} />
              <p>
                In another terminal. The response must be <code>OK</code>:
              </p>
              <CodeBlock lang="bash" code="curl http://localhost:8080/health" />
            </Step>
          </Section>

          <Section id="console" n={6} title="Open the console">
            <CodeBlock lang="bash" code={`kubectl -n ${NS} port-forward svc/kerneleye-ui 3000:80`} />
            <p>
              Open <code>http://localhost:3000</code>. The status at the bottom of the navigation shows{" "}
              <strong>Live</strong> when metrics are arriving.
            </p>
            <p>
              For permanent access, use an Ingress. Read <a href="#security">Security</a> first, because the console
              has no login. Save the following as <code>kerneleye-values.yaml</code>:
            </p>
            <CodeBlock title="kerneleye-values.yaml" lang="yaml" code={ingressValues} />
            <p>
              Apply it as shown in <a href="#configure">Configure</a>.
            </p>
          </Section>

          <Section id="configure" n={7} title="Configure">
            <div className="guide-table-wrap">
              <table className="guide-table">
                <thead>
                  <tr>
                    <th>Setting</th>
                    <th>Default</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {settings.map((s) => (
                    <tr key={s.key}>
                      <td>
                        <code>{s.key}</code>
                      </td>
                      <td>{s.def}</td>
                      <td>{s.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              The complete list is in{" "}
              <a href={repoFile("charts/kerneleye/values.yaml")} target="_blank" rel="noreferrer">
                charts/kerneleye/values.yaml
              </a>
              .
            </p>
            <p>
              Apply changes with <code>helm upgrade</code>. Use the same chart source as the installation:{" "}
              <code>./charts/kerneleye</code>, or the <code>oci://</code> address together with its{" "}
              <code>--version</code>.
            </p>
            <CodeBlock
              lang="bash"
              code={`helm upgrade kerneleye ./charts/kerneleye --namespace ${NS} \\\n  --reuse-values -f kerneleye-values.yaml`}
            />
            <h3 className="guide-sub">External MongoDB</h3>
            <p>It must be a replica set. Store the connection string in a Secret, then add both settings to the install command:</p>
            <CodeBlock
              lang="bash"
              code={`kubectl -n ${NS} create secret generic kerneleye-mongo-uri \\\n  --from-literal=uri='mongodb://USER:PASSWORD@HOST:27017/kerneleye?replicaSet=rs0&authSource=admin'`}
            />
            <CodeBlock lang="bash" code="  --set mongo.enabled=false --set mongo.existingSecret.name=kerneleye-mongo-uri" />
          </Section>

          <Section id="optional" n={8} title="Enable optional features">
            <h3 className="guide-sub">Scheduler</h3>
            <p>Set the scheduler name in each workload that should use it. Other workloads are not affected.</p>
            <CodeBlock
              lang="yaml"
              code={`spec:\n  template:\n    spec:\n      schedulerName: kerneleye-scheduler`}
            />
            <h3 className="guide-sub">Routing</h3>
            <p>Enable local redirect policies in an existing Cilium installation:</p>
            <CodeBlock lang="bash" code="cilium config set enable-local-redirect-policy true" />
            <h3 className="guide-sub">Pod restart from the console</h3>
            <p>
              The chart does not grant permission to delete pods, so the <em>Down Pod</em>, <em>Restart Pod</em> and{" "}
              <em>Delete Pod</em> actions are refused by default. To allow them in every namespace, apply:
            </p>
            <CodeBlock lang="yaml" code={podRestartRbac} />
            <div className="callout">
              Anyone who can open the console can then delete pods. To limit this to one namespace, use a{" "}
              <code>Role</code> and <code>RoleBinding</code> instead.
            </div>
            <h3 className="guide-sub">Metrics collection</h3>
            <p>
              The daemon exposes Prometheus metrics at <code>/metrics</code> on its API port.
            </p>
          </Section>

          <Section id="upgrade" n={9} title="Upgrade and roll back">
            <h3 className="guide-sub">Published release</h3>
            <CodeBlock
              lang="bash"
              code={`helm upgrade kerneleye ${install.chart} \\\n  --version <new-version> --namespace ${NS} --reuse-values`}
            />
            <h3 className="guide-sub">From source</h3>
            <p>
              Build and load the images with a <strong>new tag</strong>, then:
            </p>
            <CodeBlock
              lang="bash"
              code={`helm upgrade kerneleye ./charts/kerneleye --namespace ${NS} --reuse-values \\\n  --set daemon.image.tag=<new-tag> --set ui.image.tag=<new-tag>`}
            />
            <h3 className="guide-sub">Roll back</h3>
            <CodeBlock
              lang="bash"
              code={`helm history kerneleye --namespace ${NS}\nhelm rollback kerneleye <revision> --namespace ${NS}`}
            />
          </Section>

          <Section id="uninstall" n={10} title="Uninstall">
            <CodeBlock lang="bash" code={`helm uninstall kerneleye --namespace ${NS}`} />
            <p>
              MongoDB volumes are kept so that data is not lost by accident.{" "}
              <strong>The next command permanently deletes all stored rules, policies and settings:</strong>
            </p>
            <CodeBlock lang="bash" code={`kubectl -n ${NS} delete pvc -l app.kubernetes.io/name=kerneleye-mongo`} />
            <p>If the namespace contains nothing else, and you no longer need it:</p>
            <CodeBlock lang="bash" code={`kubectl delete namespace ${NS}`} />
            <p>If you applied the optional pod restart permission:</p>
            <CodeBlock lang="bash" code="kubectl delete clusterrolebinding,clusterrole kerneleye-pod-restart" />
          </Section>

          <Section id="security" n={11} title="Security">
            <div className="grid-2">
              {security.map((s) => (
                <div key={s.title} className="card">
                  <span className="card-icon">
                    <Icon name={s.icon} />
                  </span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section id="troubleshooting" n={12} title="Troubleshooting">
            <p>Start with these commands:</p>
            <CodeBlock
              lang="bash"
              code={`kubectl -n ${NS} get pods -o wide
kubectl -n ${NS} get events --sort-by=.lastTimestamp
kubectl -n ${NS} logs daemonset/ebpf-daemon --tail=100`}
            />
            <div className="guide-table-wrap">
              <table className="guide-table">
                <thead>
                  <tr>
                    <th>Symptom</th>
                    <th>Cause and resolution</th>
                  </tr>
                </thead>
                <tbody>
                  {troubleshooting.map((t) => (
                    <tr key={t.symptom}>
                      <td>
                        <strong>{t.symptom}</strong>
                      </td>
                      <td>{t.fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="callout">
              To report a problem,{" "}
              <a href={contactLink("Installation problem")} target="_blank" rel="noreferrer">
                open an issue
              </a>{" "}
              and include the Kubernetes version, the node kernel version, the output of{" "}
              <code>helm list -n {NS}</code>, and the daemon log.
            </div>
          </Section>
        </article>
      </div>
    </>
  );
}
