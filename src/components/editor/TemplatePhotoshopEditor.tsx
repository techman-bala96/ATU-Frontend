"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, FabricImage, Rect, Textbox, type FabricObject } from "fabric";

import { EditorShell, type EditorShellPanelId } from "@/components/editor/EditorShell";
import type { Slot } from "@/lib/api";

type Tool = "move" | "transform" | "text" | "hand" | "zoom";

type HistoryEntry = {
  label: string;
  slots: SlotDraft[];
};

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

const TOOLS: { id: Tool; label: string; tip: string }[] = [
  { id: "move", label: "V", tip: "Move" },
  { id: "transform", label: "T", tip: "Transform" },
  { id: "text", label: "I", tip: "Type" },
  { id: "hand", label: "H", tip: "Hand" },
  { id: "zoom", label: "Z", tip: "Zoom" },
];

function slotsToDraft(slots: Slot[]): SlotDraft[] {
  return slots.map((s) => ({
    slot_name: s.slot_name,
    x: s.bbox.x,
    y: s.bbox.y,
    w: s.bbox.w,
    h: s.bbox.h,
    z_index: s.z_index ?? 0,
    blend_mode: s.blend_mode || "normal",
    opacity: 1,
    visible: true,
    locked: false,
    instruction_text: s.instruction_text || "",
  }));
}

export default function TemplatePhotoshopEditor({
  open,
  imageUrl,
  slots,
  canvasWidth,
  canvasHeight,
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
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const [tool, setTool] = useState<Tool>("move");
  const [drafts, setDrafts] = useState<SlotDraft[]>([]);
  const [activeName, setActiveName] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [viewZoom, setViewZoom] = useState(100);
  const [showGuides, setShowGuides] = useState(true);
  const [bleedPct, setBleedPct] = useState(3);
  const [rightTab, setRightTab] = useState<EditorShellPanelId>("layers");
  const [mobilePanel, setMobilePanel] = useState(false);

  const aspect = canvasWidth > 0 && canvasHeight > 0 ? canvasWidth / canvasHeight : 1.5;

  const commit = useCallback(
    (label: string, next: SlotDraft[]) => {
      setHistory((h) => {
        const base = h.slice(0, historyIndex + 1);
        const trimmed = [...base, { label, slots: next }].slice(-50);
        setHistoryIndex(trimmed.length - 1);
        return trimmed;
      });
      setDrafts(next);
    },
    [historyIndex]
  );

  useEffect(() => {
    if (!open) return;
    const next = slotsToDraft(slots);
    setDrafts(next);
    setActiveName(next[0]?.slot_name ?? null);
    setHistory([{ label: "Open", slots: next }]);
    setHistoryIndex(0);
    setViewZoom(100);
  }, [open, slots]);

  useEffect(() => {
    if (!open || !canvasElRef.current) return;
    const fabricCanvas = new Canvas(canvasElRef.current, {
      selection: true,
      preserveObjectStacking: true,
    });
    fabricRef.current = fabricCanvas;
    return () => {
      fabricCanvas.dispose();
      fabricRef.current = null;
    };
  }, [open]);

  useEffect(() => {
    const fabricCanvas = fabricRef.current;
    if (!open || !fabricCanvas) return;

    const fitWidth = Math.round(720 * (viewZoom / 100));
    const height = Math.max(Math.round(fitWidth / aspect), 1);
    fabricCanvas.setDimensions({ width: fitWidth, height });
    fabricCanvas.clear();

    const sx = fitWidth / Math.max(1, canvasWidth);
    const sy = height / Math.max(1, canvasHeight);

    FabricImage.fromURL(imageUrl)
      .then((img) => {
        img.set({
          left: 0,
          top: 0,
          selectable: false,
          evented: false,
          scaleX: sx,
          scaleY: sy,
        });
        fabricCanvas.add(img);

        if (showGuides) {
          const insetX = (bleedPct / 100) * fitWidth;
          const insetY = (bleedPct / 100) * height;
          const guide = new Rect({
            left: insetX,
            top: insetY,
            width: fitWidth - insetX * 2,
            height: height - insetY * 2,
            fill: "transparent",
            stroke: "rgba(251,113,133,0.55)",
            strokeDashArray: [6, 4],
            selectable: false,
            evented: false,
          });
          fabricCanvas.add(guide);
        }

        [...drafts]
          .filter((d) => d.visible)
          .sort((a, b) => a.z_index - b.z_index)
          .forEach((slot) => {
            const rect = new Rect({
              left: slot.x * sx,
              top: slot.y * sy,
              width: slot.w * sx,
              height: slot.h * sy,
              stroke: slot.slot_name === activeName ? "#2dd4bf" : "#34d399",
              strokeWidth: slot.slot_name === activeName ? 2.5 : 1.5,
              fill: "rgba(52, 211, 153, 0.16)",
              opacity: slot.opacity,
              selectable: tool === "move" || tool === "transform",
              evented: !slot.locked && (tool === "move" || tool === "transform"),
              lockMovementX: slot.locked || tool !== "move",
              lockMovementY: slot.locked || tool !== "move",
              hasControls: tool === "transform" && !slot.locked,
              data: { slot_name: slot.slot_name },
            });
            fabricCanvas.add(rect);

            const label = new Textbox(slot.slot_name, {
              left: slot.x * sx + 4,
              top: slot.y * sy + 4,
              fontSize: 11,
              fill: "#ecfdf5",
              selectable: false,
              evented: false,
              fontFamily: "system-ui, sans-serif",
            });
            fabricCanvas.add(label);
          });

        fabricCanvas.renderAll();
      })
      .catch(() => undefined);

    const onSelected = (e: { selected?: FabricObject[] }) => {
      const obj = e.selected?.[0] as FabricObject & { data?: { slot_name?: string } };
      const name = obj?.data?.slot_name;
      if (name) setActiveName(name);
    };
    fabricCanvas.on("selection:created", onSelected);
    fabricCanvas.on("selection:updated", onSelected);

    const onModified = (e: { target?: FabricObject }) => {
      const obj = e.target as FabricObject & { data?: { slot_name?: string } };
      const name = obj?.data?.slot_name;
      if (!name || !obj) return;
      const sx = fabricCanvas.getWidth() / Math.max(1, canvasWidth);
      const sy = fabricCanvas.getHeight() / Math.max(1, canvasHeight);
      const left = obj.left ?? 0;
      const top = obj.top ?? 0;
      const width = (obj.width ?? 0) * (obj.scaleX ?? 1);
      const height = (obj.height ?? 0) * (obj.scaleY ?? 1);
      commit(
        "Transform slot",
        drafts.map((d) =>
          d.slot_name === name
            ? {
                ...d,
                x: left / sx,
                y: top / sy,
                w: width / sx,
                h: height / sy,
              }
            : d
        )
      );
    };
    fabricCanvas.on("object:modified", onModified);

    return () => {
      fabricCanvas.off("selection:created", onSelected);
      fabricCanvas.off("selection:updated", onSelected);
      fabricCanvas.off("object:modified", onModified);
    };
  }, [
    open,
    imageUrl,
    drafts,
    canvasWidth,
    canvasHeight,
    aspect,
    viewZoom,
    tool,
    activeName,
    showGuides,
    bleedPct,
    commit,
  ]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          setHistoryIndex((i) => {
            if (i >= history.length - 1) return i;
            const next = history[i + 1];
            if (next) setDrafts(next.slots);
            return i + 1;
          });
        } else {
          setHistoryIndex((i) => {
            if (i <= 0) return i;
            const prev = history[i - 1];
            if (prev) setDrafts(prev.slots);
            return i - 1;
          });
        }
        return;
      }
      if (e.key === "Escape") onClose();
      const map: Record<string, Tool> = { v: "move", t: "transform", i: "text", h: "hand", z: "zoom" };
      const t = map[e.key.toLowerCase()];
      if (t) setTool(t);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, history, onClose]);

  const active = useMemo(
    () => drafts.find((d) => d.slot_name === activeName) || null,
    [drafts, activeName]
  );

  if (!open) return null;

  const panelContent = (
    <>
      {rightTab === "layers" && (
        <ul className="space-y-1">
          {[...drafts]
            .sort((a, b) => b.z_index - a.z_index)
            .map((d) => (
              <li key={d.slot_name}>
                <button
                  type="button"
                  onClick={() => setActiveName(d.slot_name)}
                  className={`w-full rounded-lg border px-2 py-2 text-left ${
                    activeName === d.slot_name
                      ? "border-[var(--browse-ember)]/60 bg-[var(--browse-ember)]/10"
                      : "border-white/10 bg-black/20"
                  }`}
                >
                  <p className="font-semibold text-white">{d.slot_name}</p>
                  <p className="text-[10px] text-white/45">
                    z{d.z_index} · {d.blend_mode} · {Math.round(d.opacity * 100)}%
                  </p>
                </button>
              </li>
            ))}
        </ul>
      )}
      {rightTab === "history" && (
        <ul className="space-y-1">
          {history.map((h, i) => (
            <li key={`${h.label}-${i}`}>
              <button
                type="button"
                className={`w-full rounded px-2 py-1.5 text-left text-[11px] ${
                  i === historyIndex ? "bg-[#3d3d3d] text-white" : "text-white/55"
                }`}
                onClick={() => {
                  setHistoryIndex(i);
                  setDrafts(h.slots);
                }}
              >
                {h.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {(rightTab === "props" || rightTab === "adjust") && (
        <div className="space-y-3 text-xs text-white/70">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={showGuides} onChange={(e) => setShowGuides(e.target.checked)} />
            Bleed / safe guides
          </label>
          <label className="block">
            Bleed %
            <input type="range" min={0} max={8} value={bleedPct} onChange={(e) => setBleedPct(Number(e.target.value))} className="mt-1 w-full accent-[var(--browse-ember)]" />
          </label>
          {active && (
            <>
              <p className="font-semibold text-white">{active.slot_name}</p>
              <p className="rounded border border-white/10 bg-black/30 p-2 text-[11px] text-white/50">
                {active.instruction_text || "No instruction text"}
              </p>
              <label className="block">
                Opacity
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={Math.round(active.opacity * 100)}
                  onChange={(e) =>
                    commit(
                      "Opacity",
                      drafts.map((d) =>
                        d.slot_name === active.slot_name
                          ? { ...d, opacity: Number(e.target.value) / 100 }
                          : d
                      )
                    )
                  }
                  className="mt-1 w-full accent-[var(--browse-ember)]"
                />
              </label>
            </>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="fixed inset-0 z-[70]">
      <EditorShell
        mode="template"
        title={title}
        subtitle="Slot frames · masks · overlays · type · transform — Photoshop-class Gambit canvas"
        tools={TOOLS}
        tool={tool}
        onToolChange={(id) => setTool(id as Tool)}
        panel={rightTab}
        onPanelChange={setRightTab}
        panels={["layers", "adjust", "history", "props"]}
        panelContent={panelContent}
        zoom={viewZoom}
        onZoomChange={setViewZoom}
        showGuides={showGuides}
        onToggleGuides={() => setShowGuides((g) => !g)}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={() => {
          setHistoryIndex((i) => {
            if (i <= 0) return i;
            const prev = history[i - 1];
            if (prev) setDrafts(prev.slots);
            return i - 1;
          });
        }}
        onRedo={() => {
          setHistoryIndex((i) => {
            if (i >= history.length - 1) return i;
            const next = history[i + 1];
            if (next) setDrafts(next.slots);
            return i + 1;
          });
        }}
        mobilePanelOpen={mobilePanel}
        onMobilePanelToggle={() => setMobilePanel((v) => !v)}
        headerActions={
          <>
            <button type="button" className="rounded px-2 py-1 hover:bg-white/10" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="rounded bg-[var(--browse-ember)] px-3 py-1 text-[11px] font-bold text-black"
              onClick={() => {
                onSave?.(drafts);
                onClose();
              }}
            >
              Save
            </button>
          </>
        }
        canvas={
          <div className="flex h-full items-center justify-center overflow-auto p-4">
            <div className="overflow-hidden rounded-sm ring-1 ring-white/10">
              <canvas ref={canvasElRef} />
            </div>
          </div>
        }
      />
    </div>
  );
}
