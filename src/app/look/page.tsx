"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import BrandMark from "@/components/brand/BrandMark";
import GoldDivider from "@/components/studio/GoldDivider";
import StudioShell from "@/components/studio/StudioShell";
import { STYLE_FAMILY_OPTIONS } from "@/lib/templateMeta";

const LOOK_COPY: Record<string, { body: string; cta: string; tone: "trad" | "candid" | "both" }> = {
  traditional: {
    body: "Timeless composition. Classic storytelling. Perfectly structured albums with heritage and elegance.",
    cta: "Choose Traditional",
    tone: "trad",
  },
  candid: {
    body: "Natural moments. Real emotions. Candid storytelling captured with authenticity and soul.",
    cta: "Choose Candid",
    tone: "candid",
  },
  traditional_candid: {
    body: "Blend formal structure with living moments — Traditional + Candid packs in one album shelf.",
    cta: "Choose Traditional + Candid",
    tone: "both",
  },
};

function lookGradient(tone: "trad" | "candid" | "both") {
  if (tone === "candid") {
    return "radial-gradient(circle at 40% 30%, rgba(212,140,90,0.35), transparent 50%), linear-gradient(145deg,#2a1712,#0d0c0a)";
  }
  if (tone === "both") {
    return "radial-gradient(circle at 30% 25%, rgba(201,162,78,0.32), transparent 45%), radial-gradient(circle at 70% 40%, rgba(212,140,90,0.28), transparent 48%), linear-gradient(145deg,#24180f,#0d0c0a)";
  }
  return "radial-gradient(circle at 40% 30%, rgba(201,162,78,0.35), transparent 50%), linear-gradient(145deg,#24180f,#0d0c0a)";
}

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
          {event} · Three looks. Intelligent results.
        </p>
        <GoldDivider />

        <div className="grid gap-5 lg:grid-cols-3">
          {STYLE_FAMILY_OPTIONS.map((look) => {
            const copy = LOOK_COPY[look.value];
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
                  <h2 className="font-display text-xl uppercase tracking-[0.08em] text-[var(--gold-bright)] sm:text-2xl">
                    {look.label}
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-[#d7cbb4]">{copy.body}</p>
                <div
                  className="my-5 aspect-[16/10] rounded-sm border border-[var(--line-soft)]"
                  style={{ background: lookGradient(copy.tone) }}
                />
                <Link
                  href={`/gambits?event=${encodeURIComponent(event)}&style=${look.value}`}
                  className="btn-ghost-gold w-full uppercase tracking-[0.1em]"
                >
                  {copy.cta} ›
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
