"use client";

import { useState } from "react";

/** Copies a citation (e.g. BibTeX) to the clipboard, with a short confirmation. */
export function CopyCitation({ text, label = "Copy BibTeX" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <button type="button" onClick={copy} className="btn btn-ghost" aria-live="polite">
      {copied ? "Citation copied" : label}
    </button>
  );
}
