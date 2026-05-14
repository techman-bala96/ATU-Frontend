"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { deleteTemplate, listTemplates, type TemplateRecord } from "@/lib/api";
import { EVENT_OPTIONS, ORIENTATION_OPTIONS, SHEET_BY_ORIENTATION, STYLE_OPTIONS } from "@/lib/templateMeta";

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TemplateRecord | null>(null);

  const [eventType, setEventType] = useState("");
  const [orientation, setOrientation] = useState("");
  const [sheetSize, setSheetSize] = useState("");
  const [styleType, setStyleType] = useState("");

  useEffect(() => {
    listTemplates()
      .then(setTemplates)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load templates"))
      .finally(() => setLoading(false));
  }, []);

  const isComplete = Boolean(eventType && orientation && sheetSize && styleType);

  const filtered = useMemo(
    () =>
      templates.filter(
        (item) =>
          item.event_type === eventType &&
          item.orientation === orientation &&
          item.sheet_size === sheetSize &&
          item.style_type === styleType,
      ),
    [templates, eventType, orientation, sheetSize, styleType],
  );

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

  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-8 text-zinc-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Template Library</h1>
            <p className="mt-1 text-sm text-zinc-400">Select Event → Orientation → Size → Style to view template cards.</p>
          </div>
          <Link
            href="/templates/new"
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            Add Template
          </Link>
        </header>

        {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

        <section className="grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 md:grid-cols-4">
          <select
            value={eventType}
            onChange={(e) => {
              setEventType(e.target.value);
              setOrientation("");
              setSheetSize("");
              setStyleType("");
            }}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
          >
            <option value="">Event</option>
            {EVENT_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <select
            value={orientation}
            disabled={!eventType}
            onChange={(e) => {
              setOrientation(e.target.value);
              setSheetSize("");
              setStyleType("");
            }}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm disabled:opacity-50"
          >
            <option value="">Orientation</option>
            {ORIENTATION_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <select
            value={sheetSize}
            disabled={!orientation}
            onChange={(e) => {
              setSheetSize(e.target.value);
              setStyleType("");
            }}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm disabled:opacity-50"
          >
            <option value="">Size</option>
            {(SHEET_BY_ORIENTATION[orientation] || []).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <select
            value={styleType}
            disabled={!sheetSize}
            onChange={(e) => setStyleType(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm disabled:opacity-50"
          >
            <option value="">Style</option>
            {STYLE_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </section>

        {loading ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-sm text-zinc-400">Loading templates...</div>
        ) : !isComplete ? (
          <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-8 text-sm text-zinc-400">
            Complete all 4 selections to view template cards.
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-8 text-sm text-zinc-400">
            No templates found for this combination.
          </div>
        ) : (
          <section className="space-y-3">
            <h2 className="text-lg font-medium">Matching Templates</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((tpl) => (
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
                    className="absolute right-3 top-3 rounded-md border border-red-500/60 bg-red-500/10 px-2 py-1 text-[10px] font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
                  >
                    {deletingId === tpl.id ? "Deleting..." : "Delete"}
                  </button>
                  <div className="mb-3 aspect-video overflow-hidden rounded-lg bg-zinc-800">
                    <img src={tpl.preview_url} alt="Template preview" className="h-full w-full object-cover" />
                  </div>
                  <p className="text-xs text-zinc-500">
                    {tpl.event_type} / {tpl.orientation} / {tpl.sheet_size} / {tpl.style_type}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {pendingDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
            <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl shadow-black/60">
              <h3 className="text-lg font-semibold text-zinc-100">Delete template?</h3>
              <p className="mt-2 text-sm text-zinc-400">
                This will permanently remove:
              </p>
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
