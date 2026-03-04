"use client";

import React, { useState } from "react";

export type SlotFrame = {
  slot_id: string;
  x_pct: number;
  y_pct: number;
  w_pct: number;
  h_pct: number;
  z_index?: number;
  instructions?: { text?: string };
};

type Props = {
  imageUrl: string;
  frames: SlotFrame[];
  /** When true, slots are clickable and show instruction input; when false, only hover tooltips */
  editMode?: boolean;
  selectedSlotId: string | null;
  onSelectSlot?: (slotId: string | null) => void;
  slotInstructions?: Record<string, string>;
  onInstructionChange?: (slotId: string, text: string) => void;
  className?: string;
};

export function TemplatePreviewWithSlots({
  imageUrl,
  frames,
  editMode = false,
  selectedSlotId,
  onSelectSlot,
  slotInstructions = {},
  onInstructionChange,
  className = "",
}: Props) {
  const [hoverSlotId, setHoverSlotId] = useState<string | null>(null);

  const getInstruction = (f: SlotFrame) =>
    slotInstructions[f.slot_id] ?? (typeof f.instructions === "object" && f.instructions?.text) ?? "";

  return (
    <div className={`relative w-full ${className}`}>
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-zinc-800/80">
        <img
          src={imageUrl}
          alt="Template preview"
          className="h-full w-full object-contain"
          draggable={false}
        />
        {frames.length > 0 &&
          frames.map((f) => {
            const isSelected = selectedSlotId === f.slot_id;
            const isHover = hoverSlotId === f.slot_id;
            const text = getInstruction(f);
            return (
              <div
                key={f.slot_id}
                className={`absolute border-2 border-emerald-400/70 bg-emerald-500/20 transition-all duration-150 ${editMode ? "cursor-pointer" : "cursor-default"}`}
                style={{
                  left: `${f.x_pct}%`,
                  top: `${f.y_pct}%`,
                  width: `${f.w_pct}%`,
                  height: `${f.h_pct}%`,
                  zIndex: f.z_index ?? 0,
                  borderColor: isSelected ? "rgb(52 211 153)" : isHover ? "rgba(52, 211, 153, 0.8)" : undefined,
                  backgroundColor: isSelected ? "rgba(52, 211, 153, 0.25)" : isHover ? "rgba(52, 211, 153, 0.15)" : undefined,
                }}
                onClick={() => editMode && onSelectSlot?.(isSelected ? null : f.slot_id)}
                onMouseEnter={() => setHoverSlotId(f.slot_id)}
                onMouseLeave={() => setHoverSlotId(null)}
              >
                {(isHover || isSelected) && (text || editMode) && (
                  <div
                    className="absolute bottom-full left-0 z-10 mb-1 max-w-[220px] rounded-lg border border-zinc-600 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 shadow-xl"
                    style={{ minWidth: "80px" }}
                  >
                    {text || "Click to add instruction"}
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
