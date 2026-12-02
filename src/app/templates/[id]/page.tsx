"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { BrandLockup } from "@/components/brand/BrandMark";
import FabricBlueprintPreview from "@/components/FabricBlueprintPreview";
import TemplatePhotoshopEditor from "@/components/editor/TemplatePhotoshopEditor";
import PageBackButton from "@/components/PageBackButton";
import { getTemplate, updateTemplateSlotInstruction, type SlotBrief, type TemplateDetail } from "@/lib/api";

function BriefChips({ brief }: { brief: SlotBrief }) {
  const chips: string[] = [];
  if (brief.chapter) chips.push(`chapter:${brief.chapter}`);
  if (brief.scene_type) chips.push(`scene:${brief.scene_type}`);
  if (brief.pose_type) chips.push(`pose:${brief.pose_type}`);
  if (brief.min_faces != null || brief.max_faces != null) {
    if (brief.min_faces != null && brief.max_faces != null && brief.min_faces === brief.max_faces) {
      chips.push(`faces:${brief.min_faces}`);
    } else if (brief.min_faces != null && brief.max_faces != null) {
      chips.push(`faces:${brief.min_faces}-${brief.max_faces}`);
    } else if (brief.min_faces != null) {
      chips.push(`faces:≥${brief.min_faces}`);
    } else {
      chips.push(`faces:≤${brief.max_faces}`);
    }
  }
  for (const role of brief.must_include_roles || []) chips.push(`+${role}`);
  for (const role of brief.must_exclude_roles || []) chips.push(`-${role}`);
  for (const obj of brief.required_objects || []) chips.push(`obj:${obj}`);
  if (!chips.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {chips.map((chip) => (
        <span
          key={chip}
          className="rounded border border-sky-700/50 bg-sky-950/60 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-sky-200"
        >
          {chip}
        </span>
      ))}
    </div>
  );
}

export default function TemplateDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [template, setTemplate] = useState<TemplateDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [instructionDrafts, setInstructionDrafts] = useState<Record<string, string>>({});
  const [savingSlot, setSavingSlot] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    getTemplate(id)
      .then((data) => {
        setTemplate(data);
        const map: Record<string, string> = {};
        data.slots.forEach((slot) => {
          map[slot.slot_name] = slot.instruction_text || "";
        });
        setInstructionDrafts(map);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load template"))
      .finally(() => setLoading(false));
  }, [id]);

  async function saveInstruction(slotName: string) {
    if (!template) return;
    setSavingSlot(slotName);
    setError("");
    try {
      const updatedSlot = await updateTemplateSlotInstruction(
        template.id,
        slotName,
        instructionDrafts[slotName] || "",
      );
      setTemplate((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          slots: prev.slots.map((s) => (s.slot_name === slotName ? updatedSlot : s)),
        };
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save instruction");
    } finally {
      setSavingSlot(null);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 px-6 py-8 text-zinc-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <PageBackButton fallbackHref="/templates" />
            <BrandLockup compact inverted markSize={36} />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">Template Blueprint View</h1>
            {template && (
              <p className="text-xs text-zinc-500">
                {template.event_type} / {template.orientation} / {template.sheet_size} / {template.style_type}
              </p>
            )}
          </div>
          {template && (
            <button
              type="button"
              onClick={() => setEditorOpen(true)}
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-500"
            >
              Open Photoshop-class editor
            </button>
          )}
        </header>

        {loading ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-sm text-zinc-400">Loading template...</div>
        ) : error ? (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>
        ) : template ? (
          <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
            <FabricBlueprintPreview
              imageUrl={template.preview_url}
              slots={template.slots}
              canvasWidth={template.canvas_width}
              canvasHeight={template.canvas_height}
            />

            <div className="grid gap-2 md:grid-cols-2">
              {template.slots.map((slot) => (
                <div key={slot.slot_name} className="rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-xs">
                  <p className="font-medium text-zinc-200">{slot.slot_name}</p>
                  <p className="text-zinc-500">
                    x:{slot.bbox.x} y:{slot.bbox.y} w:{slot.bbox.w} h:{slot.bbox.h}
                  </p>
                  {slot.bbox_norm && (
                    <p className="text-zinc-500">
                      norm: {slot.bbox_norm.x}, {slot.bbox_norm.y}, {slot.bbox_norm.w}, {slot.bbox_norm.h}
                    </p>
                  )}
                  <p className="text-zinc-500">
                    {slot.mask_type} / z:{slot.z_index} / {slot.blend_mode || "normal"}
                  </p>
                  {slot.slot_brief && <BriefChips brief={slot.slot_brief} />}
                  {slot.slot_brief?.raw_layer_name && (
                    <p className="mt-1 truncate text-[10px] text-zinc-600" title={slot.slot_brief.raw_layer_name}>
                      PSD: {slot.slot_brief.raw_layer_name}
                    </p>
                  )}
                  <div className="mt-2 space-y-1">
                    <p className="text-zinc-400">Slot instruction</p>
                    <textarea
                      value={instructionDrafts[slot.slot_name] || ""}
                      onChange={(e) =>
                        setInstructionDrafts((prev) => ({
                          ...prev,
                          [slot.slot_name]: e.target.value,
                        }))
                      }
                      rows={2}
                      className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-200"
                      placeholder="Describe which photo to place in this slot"
                    />
                    <button
                      type="button"
                      onClick={() => saveInstruction(slot.slot_name)}
                      disabled={savingSlot === slot.slot_name}
                      className="rounded-md bg-emerald-500 px-2 py-1 text-xs font-medium text-zinc-950 disabled:opacity-50"
                    >
                      {savingSlot === slot.slot_name ? "Saving..." : "Save instruction"}
                    </button>
                  </div>
                  {(slot.overlaps_with?.length ?? 0) > 0 && (
                    <p className="text-zinc-400">overlaps: {slot.overlaps_with?.join(", ")}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {template && (
        <TemplatePhotoshopEditor
          open={editorOpen}
          title={`Template editor · ${template.id}`}
          imageUrl={template.preview_url}
          slots={template.slots}
          canvasWidth={template.canvas_width}
          canvasHeight={template.canvas_height}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  );
}
