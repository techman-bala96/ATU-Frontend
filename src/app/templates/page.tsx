"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  deleteTemplate,
  listTemplates,
  resolveStyleFamily,
  type TemplateRecord,
} from "@/lib/api";
import {
  BIT_DEPTH_OPTIONS,
  EVENT_OPTIONS,
  RESOLUTION_DPI_OPTIONS,
  SHEET_SIZE_OPTIONS,
  STYLE_FAMILY_OPTIONS,
  styleFamilyLabel,
} from "@/lib/templateMeta";

function Chip({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "accent" | "candid" | "trad";
}) {
  const toneClass =
    tone === "accent"
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
      : tone === "candid"
        ? "border-rose-400/40 bg-rose-500/10 text-rose-200"
        : tone === "trad"
          ? "border-amber-400/40 bg-amber-500/10 text-amber-100"
          : "border-zinc-600 bg-zinc-800/80 text-zinc-300";
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${toneClass}`}>
      {children}
    </span>
  );
}

function selectClass(disabled?: boolean) {
  return `rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm ${disabled ? "opacity-50" : ""}`;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TemplateRecord | null>(null);

  const [eventType, setEventType] = useState("");
  const [styleFamily, setStyleFamily] = useState("");
  const [sheetSize, setSheetSize] = useState("");
  const [resolutionDpi, setResolutionDpi] = useState("");
  const [bitDepth, setBitDepth] = useState("");

  const isComplete = Boolean(eventType && styleFamily && sheetSize && resolutionDpi && bitDepth);
  const styleLabel = styleFamily ? styleFamilyLabel(styleFamily) : "";

  useEffect(() => {
    if (!isComplete) {
      setTemplates([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    listTemplates({
      event_type: eventType,
      style_family: styleFamily,
      sheet_size: sheetSize,
      resolution_dpi: resolutionDpi,
      bit_depth: bitDepth,
    })
      .then((rows) => {
        if (cancelled) return;
        // Soft client filter: when a field exists on the row, enforce it.
        // Missing catalog fields (pre-filter API) are allowed so the UI still works.
        const filtered = rows.filter((item) => {
          if (item.event_type && item.event_type !== eventType) return false;
          if (item.sheet_size) {
            const norm = item.sheet_size.replace(/×/gi, "x").toLowerCase();
            if (norm !== sheetSize.toLowerCase()) return false;
          }
          if (item.style_family || item.style_type) {
            if (resolveStyleFamily(item) !== styleFamily.toLowerCase()) return false;
          }
          if (item.resolution_dpi != null && String(item.resolution_dpi) !== String(resolutionDpi)) {
            return false;
          }
          if (item.bit_depth != null && String(item.bit_depth) !== String(bitDepth)) return false;
          return true;
        });
        setTemplates(filtered);
      })
      .catch((e) => {
        if (cancelled) return;
        setTemplates([]);
        setError(e instanceof Error ? e.message : "Failed to load templates");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isComplete, eventType, styleFamily, sheetSize, resolutionDpi, bitDepth]);

  async function handleDelete(templateId: string) {
    setError("");
    setDeletingId(templateId);
    try {
      await deleteTemplate(templateId);
      setTemplates((prev) => prev.filter((item) => item.id !== templateId));
      setPendingDelete(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete template");
    } finally {
      setDeletingId(null);
    }
  }

  function resetFromEvent(next: string) {
    setEventType(next);
    setStyleFamily("");
    setSheetSize("");
    setResolutionDpi("");
    setBitDepth("");
  }

  function resetFromStyle(next: string) {
    setStyleFamily(next);
    setSheetSize("");
    setResolutionDpi("");
    setBitDepth("");
  }

  function resetFromSize(next: string) {
    setSheetSize(next);
    setResolutionDpi("");
    setBitDepth("");
  }

  function resetFromDpi(next: string) {
    setResolutionDpi(next);
    setBitDepth("");
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-8 text-zinc-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Template Library</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Event → Traditional / Candid → sheet size → dpi → color bit → matching Gambit templates.
            </p>
          </div>
          <Link
            href="/templates/new"
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            Add Template
          </Link>
        </header>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert">
            {error}
          </div>
        )}

        <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">1. Event</span>
              <select
                value={eventType}
                onChange={(e) => resetFromEvent(e.target.value)}
                className={selectClass()}
                aria-label="Event type"
              >
                <option value="">Select event</option>
                {EVENT_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">2. Style</span>
              <div className="flex gap-2">
                {STYLE_FAMILY_OPTIONS.map((option) => {
                  const active = styleFamily === option.value;
                  const disabled = !eventType;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      disabled={disabled}
                      onClick={() => resetFromStyle(option.value)}
                      className={`min-h-[38px] flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition disabled:opacity-40 ${
                        active
                          ? option.value === "candid"
                            ? "border-rose-400 bg-rose-500/20 text-rose-100"
                            : "border-amber-400 bg-amber-500/20 text-amber-50"
                          : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">3. Sheet size</span>
              <select
                value={sheetSize}
                disabled={!styleFamily}
                onChange={(e) => resetFromSize(e.target.value)}
                className={selectClass(!styleFamily)}
                aria-label="Sheet size"
              >
                <option value="">Select size</option>
                {SHEET_SIZE_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {value.replace("x", "×")}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">4. Resolution</span>
              <select
                value={resolutionDpi}
                disabled={!sheetSize}
                onChange={(e) => resetFromDpi(e.target.value)}
                className={selectClass(!sheetSize)}
                aria-label="Resolution dpi"
              >
                <option value="">Select dpi</option>
                {RESOLUTION_DPI_OPTIONS.map((value) => (
                  <option key={value} value={String(value)}>
                    {value} dpi
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">5. Color bit</span>
              <select
                value={bitDepth}
                disabled={!resolutionDpi}
                onChange={(e) => setBitDepth(e.target.value)}
                className={selectClass(!resolutionDpi)}
                aria-label="Color bit depth"
              >
                <option value="">Select bit depth</option>
                {BIT_DEPTH_OPTIONS.map((value) => (
                  <option key={value} value={String(value)}>
                    RGB {value}-bit
                  </option>
                ))}
              </select>
            </label>
          </div>

          {isComplete && (
            <p className="text-xs text-zinc-500">
              Querying{" "}
              <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">
                style_family={styleFamily}&sheet_size={sheetSize}&resolution_dpi={resolutionDpi}
                &bit_depth={bitDepth}
              </code>
            </p>
          )}
        </section>

        {!isComplete ? (
          <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-8 text-sm text-zinc-400">
            Complete Event → Style → Size → dpi → bit depth to load matching templates.
            <span className="mt-2 block text-zinc-500">
              Known pack facets: 15×28 · 300 dpi · RGB 16-bit (Candid default until designers tag Traditional).
            </span>
          </div>
        ) : loading ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-sm text-zinc-400" aria-live="polite">
            Loading templates for {styleLabel} · {sheetSize.replace("x", "×")} · {resolutionDpi} dpi · {bitDepth}
            -bit…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-dashed border-red-500/30 bg-red-500/5 p-8 text-sm text-zinc-400">
            <p className="font-medium text-red-200">Could not load templates</p>
            <p className="mt-2">
              The list API is unreachable or rejected the catalog filters (
              <code className="rounded bg-zinc-800 px-1 text-zinc-300">
                style_family / sheet_size / resolution_dpi / bit_depth
              </code>
              ). Retry when ATU-Backend is up, or upload a PSD after the filter API merges.
            </p>
          </div>
        ) : templates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-8 text-sm text-zinc-400">
            <p className="font-medium text-zinc-300">No matching templates</p>
            <p className="mt-2">
              No Gambit sheets for {eventType} / {styleLabel} / {sheetSize.replace("x", "×")} / {resolutionDpi}{" "}
              dpi / {bitDepth}-bit. Upload a PSD or wait for catalog packs to land.
            </p>
          </div>
        ) : (
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-medium">Matching Templates</h2>
              <p className="text-xs text-zinc-500">{templates.length} found</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((tpl) => {
                const family = resolveStyleFamily(tpl);
                const familyLabel = styleFamilyLabel(family);
                const dpi = tpl.resolution_dpi ?? Number(resolutionDpi);
                const bit = tpl.bit_depth ?? Number(bitDepth);
                return (
                  <Link
                    key={tpl.id}
                    href={`/templates/${tpl.id}`}
                    className="relative rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-left transition hover:border-emerald-400/70"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setPendingDelete(tpl);
                      }}
                      disabled={deletingId === tpl.id}
                      className="absolute right-3 top-3 z-10 rounded-md border border-red-500/60 bg-red-500/10 px-2 py-1 text-[10px] font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                      {deletingId === tpl.id ? "Deleting..." : "Delete"}
                    </button>
                    <div className="mb-3 aspect-video overflow-hidden rounded-lg bg-zinc-800">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={tpl.preview_url} alt="Template preview" className="h-full w-full object-cover" />
                    </div>
                    <p className="mb-2 truncate text-sm font-medium text-zinc-100">{tpl.event_type}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <Chip tone={family === "candid" ? "candid" : "trad"}>{familyLabel}</Chip>
                      <Chip>{(tpl.sheet_size || sheetSize).replace(/x/gi, "×")}</Chip>
                      <Chip>{dpi} dpi</Chip>
                      <Chip tone="accent">{bit}-bit{tpl.color_mode ? ` ${tpl.color_mode}` : ""}</Chip>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {pendingDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
            <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl shadow-black/60">
              <h3 className="text-lg font-semibold text-zinc-100">Delete template?</h3>
              <p className="mt-2 text-sm text-zinc-400">This will permanently remove:</p>
              <ul className="mt-2 space-y-1 text-xs text-zinc-500">
                <li>Template metadata</li>
                <li>All slot data and instructions</li>
                <li>Stored files (PSD, preview, blueprint, masks)</li>
              </ul>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingDelete(null)}
                  className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(pendingDelete.id)}
                  disabled={deletingId === pendingDelete.id}
                  className="rounded-lg bg-red-500 px-3 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-red-400 disabled:opacity-60"
                >
                  {deletingId === pendingDelete.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
