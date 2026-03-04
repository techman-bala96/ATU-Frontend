"use client";

import { useState, useEffect } from "react";
import { listTemplates, createTemplate, getEventTypes, uploadTemplateImage } from "@/lib/api";
import { detectRectangles, slotsToPercentFrames } from "@/lib/DetectionService";
import { PreviewAnimation } from "@/components/PreviewAnimation";
import { TemplatePreviewWithSlots, type SlotFrame } from "@/components/TemplatePreviewWithSlots";

type TemplateSummary = {
  id: number;
  event_type_id: number;
  orientation: string;
  sheet_size?: string | null;
  min_sheets: number;
  max_sheets: number;
  preview_image_url?: string;
  preview_frames?: string[];
  preview_sprite_url?: string;
  preview_frame_count?: number;
  template_json?: { frames?: SlotFrame[]; sheets?: { frames: SlotFrame[] }[] } | null;
};

type EventType = { id: number; name: string };

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateSummary[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);

  const [form, setForm] = useState({
    event_type_id: 1,
    orientation: "LANDSCAPE",
    sheet_size: "8x10",
  });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [templateJson, setTemplateJson] = useState<Record<string, unknown> & { frames?: SlotFrame[] } | null>(null);
  const [slotInstructions, setSlotInstructions] = useState<Record<string, string>>({});
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      // Load event types and templates independently so one failure doesn't block the other
      const [tplResult, evResult] = await Promise.allSettled([
        listTemplates(),
        getEventTypes(),
      ]);

      if (tplResult.status === "fulfilled") {
        setTemplates(tplResult.value);
      } else {
        const msg = tplResult.reason?.message ?? String(tplResult.reason);
        try {
          const parsed = JSON.parse(msg);
          if (parsed.detail && typeof parsed.detail === "string" && parsed.detail.includes("Database schema")) {
            setError("Restart the API server (it will apply the database automatically), then refresh this page.");
          } else {
            setError(msg);
          }
        } catch {
          setError(msg);
        }
      }

      if (evResult.status === "fulfilled") {
        const ev = Array.isArray(evResult.value) ? evResult.value : [];
        setEventTypes(ev);
        if (ev.length && form.event_type_id === 1) {
          setForm((f) => ({ ...f, event_type_id: ev[0].id }));
        }
      }

      setLoading(false);
    })();
  }, []);

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fn = file.name.toLowerCase();
    if (!fn.endsWith(".jpg") && !fn.endsWith(".jpeg") && !fn.endsWith(".png")) {
      setError("Use a JPEG or PNG image (export at 300 DPI for print).");
      return;
    }
    setImporting(true);
    setError("");
    setSlotInstructions({});
    setSelectedSlotId(null);
    const dpi = 300;
    try {
      const url = URL.createObjectURL(file);
      let frames: SlotFrame[] = [];
      try {
        const { slots, widthPx, heightPx } = await detectRectangles(url, dpi);
        frames = slotsToPercentFrames(slots, widthPx, heightPx, dpi);
      } finally {
        URL.revokeObjectURL(url);
      }
      const res = await uploadTemplateImage(file);
      if (res.composite_url) setPreviewUrl(res.composite_url);
      setTemplateJson({ ...res, frames });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Template upload failed");
    } finally {
      setImporting(false);
    }
  }

  function getFrames(): SlotFrame[] {
    const tj = templateJson;
    if (!tj) return [];
    if (Array.isArray(tj.frames)) return tj.frames;
    const sheets = (tj as { sheets?: { frames: SlotFrame[] }[] }).sheets;
    if (sheets?.[0]?.frames) return sheets[0].frames;
    return [];
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      if (!templateJson) throw new Error("Upload a template image (JPEG or PNG) first.");
      const frames = getFrames().map((f) => ({
        ...f,
        instructions: { text: slotInstructions[f.slot_id] ?? (f.instructions as { text?: string } | undefined)?.text ?? "" },
      }));
      const payload = {
        sheets: [{ sheet_index: 0, frames }],
      };
      await createTemplate({
        event_type_id: form.event_type_id,
        orientation: form.orientation,
        sheet_size: form.sheet_size || undefined,
        preview_image_url: previewUrl || undefined,
        template_json: payload,
        version: "1.0",
        is_public: true,
      });
      const tpl = await listTemplates();
      setTemplates(tpl);
      setShowCreate(false);
      setPreviewUrl(null);
      setTemplateJson(null);
      setSlotInstructions({});
      setSelectedSlotId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Create failed");
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-100">
        <p className="text-sm text-zinc-400">Loading templates…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-8 text-zinc-100">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Template library</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Upload and manage layout templates by event type and album orientation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="cursor-pointer rounded-full bg-emerald-500 px-5 py-2 text-sm font-semibold text-zinc-950 shadow-md shadow-emerald-500/40 transition duration-200 hover:scale-105 hover:bg-emerald-400 hover:shadow-lg hover:shadow-emerald-500/50"
          >
            New template
          </button>
        </header>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        {templates.length === 0 ? (
          <div className="flex items-center justify-center rounded-2xl border border-dashed border-zinc-700/80 bg-zinc-900/40 px-6 py-16 text-center">
            <div>
              <p className="text-sm text-zinc-400">No templates yet.</p>
              <p className="mt-1 text-sm text-zinc-500">
                Upload your first template image (JPEG or PNG) by event type and orientation to see it here.
              </p>
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="mt-4 cursor-pointer rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 shadow-md shadow-emerald-500/40 transition duration-200 hover:scale-105 hover:bg-emerald-400 hover:shadow-lg"
              >
                Add template
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((t) => {
              const slotFrames: SlotFrame[] =
                t.template_json?.sheets?.[0]?.frames ??
                (t.template_json?.frames as SlotFrame[] | undefined) ??
                [];
              const hasSlotInstructions = slotFrames.length > 0 && t.preview_image_url;
              const hasFrames = t.preview_frames && t.preview_frames.length > 0;
              const hasSprite = t.preview_sprite_url && (t.preview_frame_count ?? 0) > 1;
              return (
                <div
                  key={t.id}
                  className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 shadow-sm shadow-black/40 transition duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:border-emerald-400/70 hover:shadow-xl hover:shadow-emerald-500/20"
                >
                  <div className="aspect-video w-full overflow-hidden rounded-xl bg-zinc-800/80">
                    {hasSlotInstructions ? (
                      <TemplatePreviewWithSlots
                        imageUrl={t.preview_image_url!}
                        frames={slotFrames}
                        editMode={false}
                        selectedSlotId={null}
                        slotInstructions={{}}
                        className="h-full w-full"
                      />
                    ) : hasFrames ? (
                      <PreviewAnimation
                        mode="frames"
                        imageUrls={t.preview_frames!}
                        intervalMs={1800}
                        animateOnHover
                        className="h-full w-full"
                      />
                    ) : hasSprite ? (
                      <PreviewAnimation
                        mode="sprite"
                        imageUrl={t.preview_sprite_url!}
                        frameCount={t.preview_frame_count ?? 4}
                        durationMs={2000}
                        className="h-full w-full"
                      />
                    ) : t.preview_image_url ? (
                      <PreviewAnimation
                        mode="static"
                        imageUrl={t.preview_image_url}
                        className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                        No preview
                      </div>
                    )}
                  </div>
                  <div className="mt-3 space-y-1 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-100">
                        Template #{t.id}
                      </span>
                      <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
                        {t.orientation}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      {t.sheet_size || `${t.min_sheets}–${t.max_sheets} sheets`} · Event type #{t.event_type_id}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {showCreate && (
          <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 px-4">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950/95 p-5 shadow-2xl shadow-black/60">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">New template</h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    Choose event type, sheet orientation, and sheet size, then upload a JPEG or PNG template (300 DPI for print).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="cursor-pointer rounded-full border border-zinc-700 px-2 py-1 text-xs text-zinc-400 transition duration-200 hover:scale-105 hover:border-zinc-500 hover:text-zinc-200"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-medium text-zinc-300">
                    Event type
                    {eventTypes.length === 0 ? (
                      <p className="mt-1 text-xs text-zinc-500">Restart API, then refresh page.</p>
                    ) : (
                      <select
                        value={form.event_type_id}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, event_type_id: Number(e.target.value) }))
                        }
                        className="mt-1 w-full cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none transition duration-200 focus:border-emerald-400 focus:shadow-sm focus:shadow-emerald-500/20"
                      >
                        {eventTypes.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>

                  <label className="text-xs font-medium text-zinc-300">
                    Sheet orientation
                    <select
                      value={form.orientation}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, orientation: e.target.value }))
                      }
                      className="mt-1 w-full cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none transition duration-200 focus:border-emerald-400 focus:shadow-sm focus:shadow-emerald-500/20"
                    >
                      <option value="LANDSCAPE">Landscape</option>
                      <option value="PORTRAIT">Portrait</option>
                    </select>
                  </label>

                  <label className="text-xs font-medium text-zinc-300 sm:col-span-2">
                    Sheet size (inches)
                    <select
                      value={form.sheet_size}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, sheet_size: e.target.value }))
                      }
                      className="mt-1 w-full cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none transition duration-200 focus:border-emerald-400 focus:shadow-sm focus:shadow-emerald-500/20"
                    >
                      <optgroup label="Portrait">
                        <option value="5x7">5×7</option>
                        <option value="8x10">8×10</option>
                        <option value="8x11">8×11</option>
                        <option value="11x14">11×14</option>
                      </optgroup>
                      <optgroup label="Landscape">
                        <option value="7x5">7×5</option>
                        <option value="10x8">10×8</option>
                        <option value="8.5x11">8.5×11</option>
                        <option value="14x11">14×11</option>
                      </optgroup>
                      <optgroup label="Square">
                        <option value="8x8">8×8</option>
                        <option value="10x10">10×10</option>
                        <option value="12x12">12×12</option>
                      </optgroup>
                    </select>
                  </label>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-300">
                    Template image (JPEG or PNG)
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      onChange={handleUploadImage}
                      className="mt-1 w-full cursor-pointer rounded-lg border border-dashed border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-zinc-400 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-zinc-100 hover:border-emerald-400"
                    />
                  </label>
                  <p className="text-[11px] text-zinc-500">
                    Export at 300 DPI for print. Grey areas are detected as image slots; add instructions then save.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
                    <p className="mb-2 text-xs font-medium text-zinc-300">
                      Preview — grey areas are detected image slots. Click a slot to add instructions; hover to see them.
                    </p>
                    {importing ? (
                      <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-zinc-800/80 text-xs text-zinc-500">
                        Uploading…
                      </div>
                    ) : previewUrl ? (
                      getFrames().length > 0 ? (
                        <TemplatePreviewWithSlots
                          imageUrl={previewUrl}
                          frames={getFrames()}
                          editMode
                          selectedSlotId={selectedSlotId}
                          onSelectSlot={setSelectedSlotId}
                          slotInstructions={slotInstructions}
                          onInstructionChange={(slotId, text) =>
                            setSlotInstructions((prev) => ({ ...prev, [slotId]: text }))
                          }
                        />
                      ) : (
                        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-zinc-800/80">
                          <img
                            src={previewUrl}
                            alt="Preview"
                            className="h-full w-full object-contain"
                          />
                          <p className="absolute inset-0 flex items-center justify-center text-xs text-zinc-500">
                            No grey slots detected. Preview only.
                          </p>
                        </div>
                      )
                    ) : (
                      <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-zinc-800/80 text-xs text-zinc-500">
                        Upload a JPEG or PNG (300 DPI) to see the preview.
                      </div>
                    )}
                  </div>
                  {selectedSlotId && (
                    <div className="rounded-xl border border-emerald-500/50 bg-zinc-900/80 p-3">
                      <p className="mb-2 text-xs font-medium text-zinc-300">
                        Instruction for <span className="font-mono text-emerald-400">{selectedSlotId}</span>
                      </p>
                      <textarea
                        value={slotInstructions[selectedSlotId] ?? ""}
                        onChange={(e) =>
                          setSlotInstructions((prev) => ({ ...prev, [selectedSlotId]: e.target.value }))
                        }
                        placeholder="e.g. Use a portrait photo of the couple"
                        rows={2}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setSelectedSlotId(null)}
                        className="mt-2 cursor-pointer rounded-lg border border-zinc-600 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="cursor-pointer rounded-full border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300 transition duration-200 hover:scale-[1.02] hover:border-zinc-500 hover:text-zinc-50 hover:shadow"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating || importing || !templateJson || eventTypes.length === 0}
                    className="cursor-pointer rounded-full bg-emerald-500 px-5 py-2 text-xs font-semibold text-zinc-950 shadow-md shadow-emerald-500/40 transition duration-200 hover:scale-105 hover:bg-emerald-400 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {creating ? "Saving…" : "Save template"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
