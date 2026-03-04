"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/templates");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-200">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 px-6 py-4 shadow-xl shadow-black/40 backdrop-blur">
        <p className="text-sm text-zinc-400">Redirecting to admin templates…</p>
      </div>
    </div>
  );
}
