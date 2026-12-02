import Link from "next/link";
import { productMenu, repoFile, site } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>{site.tagline}. Kernel-level telemetry that drives routing, scaling and coordination.</p>
        </div>
        <div>
          <h4>Product</h4>
          {productMenu.map((m) => (
            <Link key={m.href} href={m.href}>
              {m.label}
            </Link>
          ))}
        </div>
        <div>
          <h4>Learn</h4>
          <Link href="/use-cases/">Use Cases</Link>
          <Link href="/get-started/">Installation guide</Link>
          <Link href="/architecture/">Architecture</Link>
          <Link href="/docs/">Documentation</Link>
          <Link href="/docs/rest-api/">API Reference</Link>
        </div>
        <div>
          <h4>Company</h4>
          <Link href="/pricing/">Pricing</Link>
          <Link href="/enterprise/">Enterprise</Link>
          <Link href="/about/">About & Team</Link>
          <a href={site.repo} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} The KernelEye authors. Released under the{" "}
          <a href={repoFile("LICENSE")} target="_blank" rel="noreferrer">
            {site.license} License
          </a>
          .
        </span>
        <span>Built with eBPF, Go and Kubernetes.</span>
      </div>
    </footer>
  );
}
