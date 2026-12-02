"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";

import BrandMark from "@/components/brand/BrandMark";
import StudioShell from "@/components/studio/StudioShell";
import { listTemplates, resolveStyleFamily, type TemplateRecord } from "@/lib/api";
import { demoGambitsForEvent, DEMO_GAMBITS } from "@/lib/demoGambits";
import {
  BIT_DEPTH_OPTIONS,
  DEFAULT_BIT_DEPTH,
  DEFAULT_DPI,
  DEFAULT_ORIENTATION,
  DEFAULT_SHEET_SIZE,
  ORIENTATION_OPTIONS,
  RESOLUTION_DPI_OPTIONS,
  SHEET_BY_ORIENTATION,
  SHEET_SIZE_OPTIONS,
  STYLE_FAMILY_OPTIONS,
  formatSheetSize,
  styleFamilyLabel,
  styleFamilyMatches,
} from "@/lib/templateMeta";

function matches(
  item: TemplateRecord,
  eventType: string,
  style: string,
  orientation: string,
  sheetSize: string,
  dpi: string,
  bit: string,
) {
  if (eventType && item.event_type && item.event_type !== eventType) return false;
  if (style) {
    const family = resolveStyleFamily(item);
    if (!styleFamilyMatches(style, family)) return false;
  }
  if (orientation && item.orientation && item.orientation !== orientation) return false;
  if (sheetSize) {
    const norm = (item.sheet_size || "").replace(/×/gi, "x").toLowerCase();
    if (norm && norm !== sheetSize.toLowerCase()) return false;
  }
  if (dpi && item.resolution_dpi != null && String(item.resolution_dpi) !== dpi) return false;
  if (bit && item.bit_depth != null && String(item.bit_depth) !== bit) return false;
  return true;
}

function GambitsContent() {
  const params = useSearchParams();
  const eventType = params.get("event") || "Wedding Reception";
  const style = params.get("style") || "candid";

  const [orientation, setOrientation] = useState(DEFAULT_ORIENTATION);
  const [sheetSize, setSheetSize] = useState(DEFAULT_SHEET_SIZE);
  const [dpi, setDpi] = useState(DEFAULT_DPI);
  const [bit, setBit] = useState(DEFAULT_BIT_DEPTH);
  const [rows, setRows] = useState<TemplateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const sizeOptions = SHEET_BY_ORIENTATION[orientation] || [...SHEET_SIZE_OPTIONS];

  useEffect(() => {
    if (!sizeOptions.includes(sheetSize)) {
      setSheetSize(sizeOptions[0] || DEFAULT_SHEET_SIZE);
    }
  }, [orientation, sizeOptions, sheetSize]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    listTemplates({
      event_type: eventType,
      // Combined look is client-matched; API gets no exclusive style_family.
      style_family: style === "traditional_candid" ? undefined : style,
      orientation,
      sheet_size: sheetSize,
      resolution_dpi: dpi,
      bit_depth: bit,
    })
      .then((data) => {
        if (cancelled) return;
        setRows(data.length > 0 ? data : demoGambitsForEvent(eventType));
      })
      .catch(() => {
        if (cancelled) return;
        setRows(demoGambitsForEvent(eventType));
        setError("");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [eventType, style, orientation, sheetSize, dpi, bit]);

  const filtered = useMemo(
    () => rows.filter((item) => matches(item, eventType, style, orientation, sheetSize, dpi, bit)),
    [rows, eventType, style, orientation, sheetSize, dpi, bit],
  );

  // If filters wipe everything, still show demos that match defaults soft-ish
  const display =
    filtered.length > 0
      ? filtered
      : DEMO_GAMBITS.filter((g) => matches(g, eventType, style, orientation, sheetSize, dpi, bit));

  function clearFilters() {
    setOrientation(DEFAULT_ORIENTATION);
    setSheetSize(DEFAULT_SHEET_SIZE);
    setDpi(DEFAULT_DPI);
    setBit(DEFAULT_BIT_DEPTH);
  }

  return (
    <StudioShell>
      <section className="rise-in grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="studio-card h-fit p-4">
          <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[var(--gold)]">Filters</p>

          <div className="mb-3 space-y-1.5">
            <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">Look</span>
            <div className="flex flex-col gap-2">
              {STYLE_FAMILY_OPTIONS.map((option) => {
                const active = style === option.value;
                const href = `/gambits?event=${encodeURIComponent(eventType)}&style=${option.value}`;
                return (
                  <Link
                    key={option.value}
                    href={href}
                    className={`rounded-md border px-2 py-2 text-center text-xs font-medium tracking-wide transition ${
                      active
                        ? "border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold-bright)]"
                        : "border-[var(--line)] text-[#cbbda4] hover:border-[var(--gold)]"
                    }`}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mb-3 space-y-1.5">
            <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">Orientation</span>
            <div className="grid grid-cols-2 gap-2">
              {ORIENTATION_OPTIONS.map((value) => {
                const active = orientation === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setOrientation(value)}
                    className={`rounded-md border px-2 py-2 text-xs font-medium tracking-wide transition ${
                      active
                        ? "border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold-bright)]"
                        : "border-[var(--line)] text-[#cbbda4] hover:border-[var(--gold)]"
                    }`}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="mb-3 block space-y-1.5">
            <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">Page size</span>
            <select
              value={sheetSize}
              onChange={(e) => setSheetSize(e.target.value)}
              className="w-full rounded-md border border-[var(--line)] bg-black/40 px-3 py-2 text-sm text-[var(--gold-bright)]"
            >
              {sizeOptions.map((size) => (
                <option key={size} value={size}>
                  {formatSheetSize(size)}
                </option>
              ))}
            </select>
          </label>

          <label className="mb-3 block space-y-1.5">
            <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">Resolution</span>
            <select
              value={dpi}
              onChange={(e) => setDpi(e.target.value)}
              className="w-full rounded-md border border-[var(--line)] bg-black/40 px-3 py-2 text-sm text-[var(--gold-bright)]"
            >
              {RESOLUTION_DPI_OPTIONS.map((value) => (
                <option key={value} value={String(value)}>
                  {value} dpi
                </option>
              ))}
            </select>
          </label>

          <label className="mb-4 block space-y-1.5">
            <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">Color depth</span>
            <select
              value={bit}
              onChange={(e) => setBit(e.target.value)}
              className="w-full rounded-md border border-[var(--line)] bg-black/40 px-3 py-2 text-sm text-[var(--gold-bright)]"
            >
              {BIT_DEPTH_OPTIONS.map((value) => (
                <option key={value} value={String(value)}>
                  {value}-bit RGB
                </option>
              ))}
            </select>
          </label>

          <button type="button" onClick={clearFilters} className="btn-ghost-gold w-full uppercase tracking-[0.12em]">
            Clear filters
          </button>

          <div className="mt-8 flex justify-center opacity-80">
            <BrandMark className="h-24 w-24" />
          </div>
        </aside>

        <div>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl text-[var(--gold-bright)] sm:text-4xl">
                {orientation} · {formatSheetSize(sheetSize)} · {dpi} dpi · {bit}-bit
              </h1>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {eventType} · {styleFamilyLabel(style)} · {display.length} results
              </p>
            </div>
            <Link href={`/look?event=${encodeURIComponent(eventType)}`} className="text-xs uppercase tracking-[0.14em] text-[var(--gold)]">
              Change look →
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-[var(--muted)]">Loading Gambits…</p>
          ) : error ? (
            <p className="text-sm text-[#ffd4d4]">{error}</p>
          ) : display.length === 0 ? (
            <div className="studio-card p-8 text-sm text-[var(--muted)]">
              No Gambits for these print filters. Try 15×28 · 300 dpi · 16-bit, or{" "}
              <Link href="/templates/new" className="text-[var(--gold)]">
                upload a PSD
              </Link>
              .
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {display.map((gambit) => {
                const family = styleFamilyLabel(resolveStyleFamily(gambit));
                return (
                  <Link key={gambit.id} href={`/templates/${gambit.id}`} className="studio-card overflow-hidden">
                    <div
                      className="aspect-[4/5] border-b border-[var(--line-soft)] p-4"
                      style={{
                        background:
                          resolveStyleFamily(gambit) === "candid"
                            ? "radial-gradient(circle at 35% 25%, rgba(212,140,90,0.35), transparent 48%), linear-gradient(160deg,#2a1712,#0c0b0a)"
                            : resolveStyleFamily(gambit) === "traditional_candid"
                              ? "radial-gradient(circle at 30% 25%, rgba(201,162,78,0.32), transparent 45%), radial-gradient(circle at 70% 40%, rgba(212,140,90,0.28), transparent 48%), linear-gradient(160deg,#24180f,#0c0b0a)"
                              : "radial-gradient(circle at 35% 25%, rgba(201,162,78,0.35), transparent 48%), linear-gradient(160deg,#24180f,#0c0b0a)",
                      }}
                    >
                      {gambit.preview_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={gambit.preview_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full flex-col justify-between">
                          <BrandMark className="h-10 w-10" />
                          <p className="font-display text-2xl text-[var(--gold-bright)]">{gambit.event_type}</p>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2 p-4">
                      <h2 className="font-display text-lg uppercase tracking-[0.06em] text-[var(--gold-bright)]">
                        {family} Gambit
                      </h2>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                        {gambit.orientation || orientation} · {formatSheetSize(gambit.sheet_size || sheetSize)} ·{" "}
                        {gambit.resolution_dpi ?? dpi} dpi · {gambit.bit_depth ?? bit}-bit
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </StudioShell>
  );
}

export default function GambitsPage() {
  return (
    <Suspense
      fallback={
        <StudioShell>
          <p className="text-sm text-[var(--muted)]">Opening Gambit library…</p>
        </StudioShell>
      }
    >
      <GambitsContent />
    </Suspense>
  );
}
