"use client";

import Link from "next/link";

import BrandMark from "@/components/brand/BrandMark";
import GoldDivider from "@/components/studio/GoldDivider";
import StudioShell from "@/components/studio/StudioShell";
import { EVENT_SHELF } from "@/lib/templateMeta";

export default function EventsPage() {
  return (
    <StudioShell>
      <section className="rise-in">
        <h1 className="font-display text-center text-4xl tracking-[0.12em] text-[var(--gold-bright)] sm:text-5xl">
          EVENTS
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-[#d7cbb4] sm:text-base">
          Curated Indian occasions. Beautiful albums. Intelligent storytelling.
        </p>
        <GoldDivider />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {EVENT_SHELF.map((event) => (
            <Link
              key={event.name}
              href={`/look?event=${encodeURIComponent(event.name)}`}
              className="studio-card grid grid-cols-[1.05fr_0.95fr] overflow-hidden"
            >
              <div className="flex flex-col justify-center gap-3 p-4 sm:p-5">
                <BrandMark className="h-8 w-8" />
                <h2 className="font-display text-lg uppercase tracking-[0.08em] text-[var(--gold-bright)] sm:text-xl">
                  {event.name}
                </h2>
                <div className="flex items-center gap-2">
                  <div className="h-px w-8 bg-[var(--gold)]" />
                  <span className="diamond !h-1.5 !w-1.5" />
                </div>
                <p className="text-xs text-[var(--muted)]">{event.blurb}</p>
              </div>
              <div
                className="min-h-[140px] border-l border-[var(--line-soft)]"
                style={{
                  background:
                    "linear-gradient(160deg, rgba(201,162,78,0.28), transparent 45%), linear-gradient(145deg, #24180f, #0d0c0a)",
                }}
              />
            </Link>
          ))}
        </div>
      </section>
    </StudioShell>
  );
}
