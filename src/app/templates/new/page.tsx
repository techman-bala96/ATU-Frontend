"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import PageBackButton from "@/components/PageBackButton";
import { uploadTemplatePsd } from "@/lib/api";
import { EVENT_OPTIONS, ORIENTATION_OPTIONS, SHEET_BY_ORIENTATION, STYLE_OPTIONS } from "@/lib/templateMeta";

export default function NewTemplatePage() {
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
      setError("Fill all fields and select PSD file.");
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
    <div className="min-h-screen bg-zinc-950 px-6 py-8 text-zinc-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex items-center gap-3">
          <PageBackButton fallbackHref="/templates" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Add Template</h1>
            <p className="text-sm text-zinc-400">
              Upload a PSD with photo layers named `slot-*` (or Frame/Photo N). Encode scene, roles, and
              face counts in the layer name so AGI can match — e.g.{" "}
              <code className="text-zinc-300">
                slot-reception-front-entrance__roles=groom+bride__faces=2__scene=entrance
              </code>
              .
            </p>
          </div>
        </header>

        {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

        <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
          <div className="grid gap-3 md:grid-cols-2">
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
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
              onChange={(e) => {
                setOrientation(e.target.value);
                setSheetSize("");
              }}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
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
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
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
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
            >
              <option value="">Style</option>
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
            className="w-full rounded-lg border border-dashed border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
          />

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {loading ? "Uploading..." : "Upload Template"}
          </button>
        </form>
      </div>
    </div>
  );
}
