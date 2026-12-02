"use client";

import { useMemo } from "react";
import {
  PremiumEditorStudio,
  type PremiumSavePayload,
} from "@/components/editor/PremiumEditorStudio";
import type { Slot } from "@/lib/api";

type SlotDraft = {
  slot_name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z_index: number;
  blend_mode: string;
  opacity: number;
  visible: boolean;
  locked: boolean;
  instruction_text: string;
};

function prettySlotName(raw: string): string {
  const cleaned = raw.replace(/[_-]+/g, " ").trim();
  if (!cleaned) return "Frame";
  const lower = cleaned.toLowerCase();
  if (lower.includes("bride")) return "Rectangle Frame Bride";
  if (lower.includes("groom")) return "Rectangle Frame Groom";
  if (lower.includes("family")) return "Rectangle Frame Family";
  return cleaned.replace(/\b\w/g, (c) => c.toUpperCase());
}

function slotsToStudio(slots: Slot[]) {
  if (!slots.length) {
    return [
      { id: "bride", name: "Bride", x: 4, y: 10, w: 28, h: 78 },
      { id: "groom", name: "Groom", x: 36, y: 10, w: 28, h: 78 },
      { id: "family", name: "Family", x: 68, y: 10, w: 28, h: 78 },
    ];
  }
  return slots.map((s, i) => {
    const b = s.bbox_norm || s.bbox;
    const asPct = (n: number) => (n <= 1.5 ? n * 100 : n);
    return {
      id: s.slot_name || `slot-${i}`,
      name: prettySlotName(s.slot_name || `Slot ${i + 1}`).replace(/^Rectangle Frame /, ""),
      x: asPct(b.x),
      y: asPct(b.y),
      w: asPct(b.w),
      h: asPct(b.h),
    };
  });
}

export default function TemplatePhotoshopEditor({
  open,
  imageUrl,
  slots,
  canvasWidth: _canvasWidth,
  canvasHeight: _canvasHeight,
  title = "Template editor",
  onClose,
  onSave,
}: {
  open: boolean;
  imageUrl: string;
  slots: Slot[];
  canvasWidth: number;
  canvasHeight: number;
  title?: string;
  onClose: () => void;
  onSave?: (drafts: SlotDraft[]) => void;
}) {
  const initialSlots = useMemo(() => slotsToStudio(slots), [slots]);

  if (!open) return null;

  return (
    <PremiumEditorStudio
      mode="template"
      product="atu"
      title={title}
      imageUrl={imageUrl || undefined}
      initialSlots={initialSlots}
      onClose={onClose}
      onSave={async (_payload: PremiumSavePayload) => {
        const drafts: SlotDraft[] = initialSlots.map((s, i) => ({
          slot_name: slots[i]?.slot_name || s.id,
          x: s.x / 100,
          y: s.y / 100,
          w: s.w / 100,
          h: s.h / 100,
          z_index: slots[i]?.z_index ?? i,
          blend_mode: slots[i]?.blend_mode || "normal",
          opacity: 1,
          visible: true,
          locked: false,
          instruction_text: slots[i]?.instruction_text || "",
        }));
        onSave?.(drafts);
        onClose();
      }}
    />
  );
}
