"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Legacy catalog route → Gambits library. */
export default function TemplatesRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/gambits");
  }, [router]);
  return (
    <div className="agi-shell flex min-h-screen items-center justify-center px-6">
      <p className="font-display text-xl text-[var(--gold-bright)]">Opening Gambits…</p>
    </div>
  );
}
