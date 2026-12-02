"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import StudioShell from "@/components/studio/StudioShell";
import { uploadTemplatePsd } from "@/lib/api";
import {
  EVENT_OPTIONS,
  ORIENTATION_OPTIONS,
  PRODUCT_BRAND,
  SHEET_BY_ORIENTATION,
  STYLE_OPTIONS,
} from "@/lib/templateMeta";

export default function UploadGambitPage() {
  const router = useRouter();
  const [eventType, setEventType] = useState("");
  const [orientation, setOrientation] = useState("");
  const [sheetSize, setSheetSize] = useState("");
  const [styleType, setStyleType] = useState("");
  const [templateFile, setTemplateFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!eventType || !orientation || !sheetSize || !styleType || !templateFile) {
      setError("Choose event, orientation, size, look, and a PSD file.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const created = await uploadTemplatePsd({
        event_type: eventType,
        orientation,
        sheet_size: sheetSize,
        style_type: styleType,
        file: templateFile,
      });
      router.push(`/templates/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <StudioShell>
      <section className="rise-in mx-auto max-w-2xl">
        <h1 className="font-display text-4xl text-[var(--gold-bright)]">Upload Gambit</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Drop a designer PSD into {PRODUCT_BRAND}. Rectangle frames become photo slots. Name photo
          layers <code className="text-[var(--gold-bright)]">slot-*</code> (or Frame/Photo N) and
          encode scene, roles, and face counts — e.g.{" "}
          <code className="text-[var(--gold-bright)]">
            slot-reception-front-entrance__roles=groom+bride__faces=2__scene=entrance
          </code>
          .
        </p>

        {error ? (
          <div className="mt-4 rounded-md border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[#ffd4d4]">
            {error}
          </div>
        ) : null}

        <form onSubmit={onSubmit} className="studio-card mt-6 space-y-4 p-5">
          <div className="grid gap-3 md:grid-cols-2">
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="rounded-md border border-[var(--line)] bg-black/40 px-3 py-2 text-sm"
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
              onChange={(e) => {
                setOrientation(e.target.value);
                setSheetSize("");
              }}
              className="rounded-md border border-[var(--line)] bg-black/40 px-3 py-2 text-sm"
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
              onChange={(e) => setSheetSize(e.target.value)}
              className="rounded-md border border-[var(--line)] bg-black/40 px-3 py-2 text-sm"
              disabled={!orientation}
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
              onChange={(e) => setStyleType(e.target.value)}
              className="rounded-md border border-[var(--line)] bg-black/40 px-3 py-2 text-sm"
            >
              <option value="">Look</option>
              {STYLE_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <input
            type="file"
            accept=".psd"
            onChange={(e) => setTemplateFile(e.target.files?.[0] ?? null)}
            className="w-full rounded-md border border-dashed border-[var(--line)] bg-black/30 px-3 py-3 text-sm"
          />
          <button type="submit" disabled={loading} className="btn-gold uppercase tracking-[0.1em] disabled:opacity-60">
            {loading ? "Uploading…" : "Upload Gambit"}
          </button>
        </form>
      </section>
    </StudioShell>
  );
}
