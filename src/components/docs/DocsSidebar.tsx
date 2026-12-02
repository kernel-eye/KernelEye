"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "../Icon";

export interface NavSection {
  section: string;
  docs: { slug: string; title: string; href: string }[];
}

/** Left-hand docs navigation. Collapses into a toggle on narrow screens. */
export function DocsSidebar({ nav }: { nav: NavSection[] }) {
  const pathname = usePathname() ?? "/docs/";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const norm = (p: string) => (p.endsWith("/") ? p : `${p}/`);
  const current = nav.flatMap((s) => s.docs).find((d) => norm(d.href) === norm(pathname));

  return (
    <nav className={`docs-nav${open ? " open" : ""}`} aria-label="Documentation">
      <button type="button" className="docs-nav-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="book" size={16} />
        <span>{current?.title ?? "Documentation"}</span>
        <Icon name="chevron" size={14} className="docs-nav-chevron" />
      </button>
      <div className="docs-nav-body">
        {nav.map((s) => (
          <div key={s.section} className="docs-nav-group">
            <p className="docs-nav-label">{s.section}</p>
            {s.docs.map((d) => {
              const active = norm(d.href) === norm(pathname);
              return (
                <Link key={d.slug} href={d.href} className={active ? "active" : undefined} aria-current={active ? "page" : undefined}>
                  {d.title}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
