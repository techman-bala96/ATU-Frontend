"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import PhotoshopGambitEditor from "@/components/editor/PhotoshopGambitEditor";
import TemplatePhotoshopEditor from "@/components/editor/TemplatePhotoshopEditor";
import StudioShell from "@/components/studio/StudioShell";
import {
  getTemplate,
  updateTemplateSlotInstruction,
  type SlotBrief,
  type TemplateDetail,
} from "@/lib/api";
import { DEMO_GAMBITS } from "@/lib/demoGambits";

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
          className="rounded border border-[var(--line)] bg-black/40 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[var(--gold-bright)]"
        >
          {chip}
        </span>
      ))}
    </div>
  );
}

function demoDetail(id: string): TemplateDetail | null {
  const base = DEMO_GAMBITS.find((g) => g.id === id);
  if (!base) return null;
  return {
    ...base,
    slots: [
      {
        slot_name: "Rectangle 1",
        bbox: { x: 400, y: 350, w: 2800, h: 3200 },
        instruction_text: "",
        mask_type: "rect",
        z_index: 1,
      },
      {
        slot_name: "Rectangle 2",
        bbox: { x: 3600, y: 400, w: 2400, h: 1800 },
        instruction_text: "",
        mask_type: "rect",
        z_index: 2,
      },
      {
        slot_name: "Rectangle 3",
        bbox: { x: 3600, y: 2400, w: 2400, h: 1600 },
        instruction_text: "",
        mask_type: "rect",
        z_index: 3,
      },
    ],
  };
}

export default function GambitEditorPage() {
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
    let cancelled = false;

    if (id.startsWith("demo-")) {
      const local = demoDetail(id);
      if (!cancelled) {
        if (local) {
          setTemplate(local);
          const map: Record<string, string> = {};
          local.slots.forEach((slot) => {
            map[slot.slot_name] = slot.instruction_text || "";
          });
          setInstructionDrafts(map);
        } else setError("Demo Gambit not found");
        setLoading(false);
      }
      return () => {
        cancelled = true;
      };
    }

    getTemplate(id)
      .then((data) => {
        if (cancelled) return;
        setTemplate(data);
        const map: Record<string, string> = {};
        data.slots.forEach((slot) => {
          map[slot.slot_name] = slot.instruction_text || "";
        });
        setInstructionDrafts(map);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load Gambit");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function saveInstruction(slotName: string) {
    if (!template || template.id.startsWith("demo-")) return;
    setSavingSlot(slotName);
    setError("");
    try {
      const updatedSlot = await updateTemplateSlotInstruction(
        template.id,
        slotName,
        instructionDrafts[slotName] || "",
      );
      setTemplate((prev) =>
        prev
          ? { ...prev, slots: prev.slots.map((s) => (s.slot_name === slotName ? updatedSlot : s)) }
          : prev,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save instruction");
    } finally {
      setSavingSlot(null);
    }
  }

  return (
    <StudioShell>
      <section className="rise-in space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--gold)]">Template / Gambit editor</p>
            <h1 className="font-display text-3xl text-[var(--gold-bright)]">Photoshop-class sheet studio</h1>
          </div>
          {template && !template.id.startsWith("demo-") ? (
            <button type="button" onClick={() => setEditorOpen(true)} className="btn-gold">
              Open premium editor
            </button>
          ) : null}
        </div>

        {loading ? (
          <p className="text-sm text-[var(--muted)]">Opening spread…</p>
        ) : error && !template ? (
          <div className="rounded-md border border-[var(--danger)]/30 bg-[var(--danger)]/5 px-4 py-3 text-sm text-[#ffd4d4]">
            {error}
          </div>
        ) : template ? (
          <>
            {error ? (
              <div className="rounded-md border border-[var(--danger)]/30 bg-[var(--danger)]/5 px-4 py-3 text-sm text-[#ffd4d4]">
                {error}
              </div>
            ) : null}
            <PhotoshopGambitEditor
              template={template}
              instructionDrafts={instructionDrafts}
              onInstructionChange={(slotName, value) =>
                setInstructionDrafts((prev) => ({ ...prev, [slotName]: value }))
              }
              onSaveInstruction={(slotName) => void saveInstruction(slotName)}
              savingSlot={savingSlot}
            />
            <div className="grid gap-2 md:grid-cols-2">
              {template.slots.map((slot) =>
                slot.slot_brief ? (
                  <div
                    key={`brief-${slot.slot_name}`}
                    className="studio-card p-3 text-xs text-[var(--muted)]"
                  >
                    <p className="font-medium text-[var(--gold-bright)]">{slot.slot_name}</p>
                    <BriefChips brief={slot.slot_brief} />
                    {slot.slot_brief.raw_layer_name ? (
                      <p className="mt-1 truncate text-[10px]" title={slot.slot_brief.raw_layer_name}>
                        PSD: {slot.slot_brief.raw_layer_name}
                      </p>
                    ) : null}
                  </div>
                ) : null,
              )}
            </div>
          </>
        ) : null}
      </section>

      {template && !template.id.startsWith("demo-") ? (
        <TemplatePhotoshopEditor
          open={editorOpen}
          title={`Template editor · ${template.id}`}
          imageUrl={template.preview_url}
          slots={template.slots}
          canvasWidth={template.canvas_width}
          canvasHeight={template.canvas_height}
          onClose={() => setEditorOpen(false)}
        />
      ) : null}
    </StudioShell>
  );
}
