import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocPage } from "@/components/docs/DocPage";
import { getDoc, HOME_SLUG } from "@/lib/docs";

export function generateMetadata(): Metadata {
  const doc = getDoc(HOME_SLUG);
  return {
    title: "Documentation",
    description: doc?.description || "Guides, concepts and reference for installing, operating and extending KernelEye.",
  };
}

export default function DocsHome() {
  const doc = getDoc(HOME_SLUG);
  if (!doc) notFound();
  return <DocPage doc={doc} />;
}
