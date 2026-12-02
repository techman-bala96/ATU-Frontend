"use client";

import Link from "next/link";

import BrandMark from "@/components/brand/BrandMark";
import GoldDivider from "@/components/studio/GoldDivider";
import StudioShell from "@/components/studio/StudioShell";
import { PRODUCT_BRAND } from "@/lib/templateMeta";

export default function HomePage() {
  return (
    <StudioShell>
      <section className="rise-in grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
        <div>
          <div className="mb-5 flex items-center gap-3">
            <BrandMark className="h-12 w-12" priority />
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[var(--gold)]">{PRODUCT_BRAND}</p>
          </div>
          <h1 className="font-display text-[clamp(2.6rem,6vw,4.4rem)] leading-[0.95] text-[var(--gold-bright)]">
            Capture the Moment.
            <span className="mt-1 block">Cherish Forever.</span>
          </h1>
          <GoldDivider />
          <p className="max-w-xl text-base leading-relaxed text-[#d7cbb4] sm:text-lg">
            AI-powered album generation that turns your candid memories into timeless, beautiful stories — Traditional,
            Candid, or Traditional + Candid, print-ready Gambits for every Indian celebration.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/look?style=traditional" className="btn-gold uppercase tracking-[0.08em]">
              Traditional
            </Link>
            <Link href="/look?style=candid" className="btn-ghost-gold uppercase tracking-[0.08em]">
              Candid
            </Link>
            <Link href="/look?style=traditional_candid" className="btn-ghost-gold uppercase tracking-[0.08em]">
              Traditional + Candid
            </Link>
          </div>
          <div className="mt-8">
            <GoldDivider label="Indian · Authentic · Unforgettable" />
          </div>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/events" className="text-xs uppercase tracking-[0.16em] text-[var(--gold)] hover:text-[var(--gold-bright)]">
              Browse events →
            </Link>
            <Link href="/gambits" className="text-xs uppercase tracking-[0.16em] text-[var(--gold)] hover:text-[var(--gold-bright)]">
              Open Gambit library →
            </Link>
          </div>
        </div>

        <div className="studio-card overflow-hidden p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2">
              <BrandMark className="h-8 w-8" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--gold)]">Featured Gambits</p>
                <p className="font-display text-xl text-[var(--gold-bright)]">15×28</p>
              </div>
            </div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#cbbda4]">Premium album preview</p>
          </div>
          <div
            className="relative aspect-[16/11] overflow-hidden rounded-sm border border-[var(--line-soft)]"
            style={{
              background:
                "radial-gradient(circle at 30% 20%, rgba(201,162,78,0.35), transparent 42%), linear-gradient(145deg, #2a1c12, #0e0c0a 60%)",
            }}
          >
            <div className="absolute inset-0 flex flex-col justify-between p-5">
              <BrandMark className="h-14 w-14 opacity-90" />
              <div>
                <p className="font-display text-3xl text-[#f6ecd8]">Wedding · Candid</p>
                <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[var(--gold)]">PSD-driven slots</p>
              </div>
            </div>
          </div>
          <div className="mt-3 flex justify-center">
            <span className="rounded-full border border-[var(--line)] bg-black/50 px-4 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[var(--gold-bright)]">
              15×28 · Portrait · Premium
            </span>
          </div>
        </div>
      </section>
    </StudioShell>
  );
}
