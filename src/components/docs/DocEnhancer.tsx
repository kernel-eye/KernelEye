"use client";

import { useEffect } from "react";

/**
 * Doc pages are static HTML. This wires up the Copy buttons on code blocks and
 * highlights the "On this page" entry for the heading currently in view.
 */
export function DocEnhancer() {
  useEffect(() => {
    const article = document.querySelector(".doc-article");
    if (!article) return;

    const onClick = async (e: Event) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-copy]");
      if (!btn) return;
      const code = btn.closest(".code-block")?.querySelector("code")?.textContent ?? "";
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = "Copied";
        setTimeout(() => (btn.textContent = "Copy"), 1600);
      } catch {
        /* clipboard unavailable */
      }
    };
    article.addEventListener("click", onClick);

    const links = new Map<string, Element>();
    document.querySelectorAll(".docs-toc a[href^='#']").forEach((a) => links.set(a.getAttribute("href")!.slice(1), a));
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!hit) return;
        links.forEach((a) => a.classList.remove("active"));
        links.get(hit.target.id)?.classList.add("active");
      },
      { rootMargin: "-80px 0px -70% 0px" },
    );
    article.querySelectorAll("h2[id], h3[id]").forEach((h) => io.observe(h));

    return () => {
      article.removeEventListener("click", onClick);
      io.disconnect();
    };
  }, []);
  return null;
}
