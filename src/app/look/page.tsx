"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import BrandMark from "@/components/brand/BrandMark";
import GoldDivider from "@/components/studio/GoldDivider";
import StudioShell from "@/components/studio/StudioShell";

function LookContent() {
  const params = useSearchParams();
  const event = params.get("event") || "Wedding Reception";
  const preferred = params.get("style") || "";

  return (
    <StudioShell>
      <section className="rise-in">
        <p className="text-center text-[11px] uppercase tracking-[0.22em] text-[var(--gold)]">Album generation</p>
        <h1 className="mt-2 text-center font-display text-4xl text-[var(--gold-bright)] sm:text-5xl">
          Choose Your Album Style
        </h1>
        <p className="mt-2 text-center text-sm text-[#d7cbb4]">
          {event} · Two distinct paths. Intelligent results.
        </p>
        <GoldDivider />

        <div className="grid gap-5 lg:grid-cols-2">
          {[
            {
              value: "traditional",
              title: "Traditional",
              body: "Timeless composition. Classic storytelling. Perfectly structured albums with heritage and elegance.",
              cta: "Choose Traditional",
            },
            {
              value: "candid",
              title: "Candid",
              body: "Natural moments. Real emotions. Candid storytelling captured with authenticity and soul.",
              cta: "Choose Candid",
            },
          ].map((look) => {
            const active = preferred === look.value;
            return (
              <article
                key={look.value}
                className={`studio-card p-5 sm:p-6 ${active ? "border-[var(--gold-bright)]" : ""}`}
              >
                <div className="mb-4 flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full border border-[var(--line)]">
                    <BrandMark className="h-7 w-7" />
                  </span>
                  <h2 className="font-display text-2xl uppercase tracking-[0.1em] text-[var(--gold-bright)]">
                    {look.title}
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-[#d7cbb4]">{look.body}</p>
                <div
                  className="my-5 aspect-[16/10] rounded-sm border border-[var(--line-soft)]"
                  style={{
                    background:
                      look.value === "candid"
                        ? "radial-gradient(circle at 40% 30%, rgba(212,140,90,0.35), transparent 50%), linear-gradient(145deg,#2a1712,#0d0c0a)"
                        : "radial-gradient(circle at 40% 30%, rgba(201,162,78,0.35), transparent 50%), linear-gradient(145deg,#24180f,#0d0c0a)",
                  }}
                />
                <Link
                  href={`/gambits?event=${encodeURIComponent(event)}&style=${look.value}`}
                  className="btn-ghost-gold w-full uppercase tracking-[0.1em]"
                >
                  {look.cta} ›
                </Link>
              </article>
            );
          })}
        </div>
      </section>
    </StudioShell>
  );
}

export default function LookPage() {
  return (
    <Suspense
      fallback={
        <StudioShell>
          <p className="text-sm text-[var(--muted)]">Loading looks…</p>
        </StudioShell>
      }
    >
      <LookContent />
    </Suspense>
  );
}
