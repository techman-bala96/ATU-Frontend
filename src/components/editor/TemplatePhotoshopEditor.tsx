"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, FabricImage, Rect, Textbox, type FabricObject } from "fabric";

import { BrandLockup, BrandMark } from "@/components/brand/BrandMark";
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
  { id: "move", label: "Mv", tip: "Move (V)" },
  { id: "transform", label: "Tr", tip: "Transform (T)" },
  { id: "text", label: "Tx", tip: "Text (I)" },
  { id: "hand", label: "Hn", tip: "Hand (H)" },
  { id: "zoom", label: "Zm", tip: "Zoom (Z)" },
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
  const [viewZoom, setViewZoom] = useState(1);
  const [showGuides, setShowGuides] = useState(true);
  const [bleedPct, setBleedPct] = useState(3);
  const [rightTab, setRightTab] = useState<"props" | "layers" | "history">("layers");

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
    setViewZoom(1);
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

    const fitWidth = Math.round(720 * viewZoom);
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

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#0b1220] text-zinc-100">
      <header className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-[#0f172a] px-3 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <BrandLockup compact inverted markSize={40} />
          <div className="hidden h-6 w-px bg-zinc-700 sm:block" />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">{title}</h2>
            <p className="text-[10px] text-zinc-500">Fabric slots · guides · history · shortcuts</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-md bg-zinc-800 px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-40"
            disabled={historyIndex <= 0}
            onClick={() => {
              setHistoryIndex((i) => {
                if (i <= 0) return i;
                const prev = history[i - 1];
                if (prev) setDrafts(prev.slots);
                return i - 1;
              });
            }}
          >
            Undo
          </button>
          <button type="button" className="rounded-md bg-zinc-800 px-2.5 py-1.5 text-[11px] font-semibold" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="rounded-md bg-teal-600 px-3 py-1.5 text-[11px] font-bold text-white"
            onClick={() => {
              onSave?.(drafts);
              onClose();
            }}
          >
            Save layout
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="flex w-12 flex-col items-center gap-1 border-r border-zinc-800 bg-[#0f172a] py-2 sm:w-14">
          <BrandMark size={34} className="mb-2 ring-1 ring-amber-500/35" />
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              title={t.tip}
              onClick={() => setTool(t.id)}
              className={`flex h-9 w-9 items-center justify-center rounded-md text-[10px] font-bold ${
                tool === t.id ? "bg-teal-600 text-white" : "text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <main className="flex min-w-0 flex-1 items-center justify-center overflow-auto bg-[radial-gradient(ellipse_at_center,#1e293b,#0b1220)] p-4">
          <div className="overflow-hidden rounded-sm ring-1 ring-zinc-700">
            <canvas ref={canvasElRef} />
          </div>
        </main>

        <aside className="flex w-[300px] flex-col border-l border-zinc-800 bg-[#0f172a] max-sm:absolute max-sm:inset-x-0 max-sm:bottom-0 max-sm:h-[40vh] max-sm:w-full">
          <div className="flex border-b border-zinc-800 text-[10px] font-bold uppercase">
            {(
              [
                ["props", "Props"],
                ["layers", "Layers"],
                ["history", "History"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setRightTab(id)}
                className={`flex-1 py-2.5 ${
                  rightTab === id ? "border-b-2 border-teal-500 text-teal-300" : "text-zinc-500"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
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
                            ? "border-teal-500/60 bg-teal-500/10"
                            : "border-zinc-800 bg-zinc-900/70"
                        }`}
                      >
                        <p className="font-semibold text-zinc-100">{d.slot_name}</p>
                        <p className="text-[10px] text-zinc-500">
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
                        i === historyIndex ? "bg-teal-600/20 text-teal-200" : "text-zinc-400"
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
            {rightTab === "props" && (
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-zinc-400">
                  <input
                    type="checkbox"
                    checked={showGuides}
                    onChange={(e) => setShowGuides(e.target.checked)}
                  />
                  Bleed / safe guides
                </label>
                <label className="block text-zinc-400">
                  Bleed %
                  <input
                    type="range"
                    min={0}
                    max={8}
                    value={bleedPct}
                    onChange={(e) => setBleedPct(Number(e.target.value))}
                    className="mt-1 w-full accent-teal-500"
                  />
                </label>
                <label className="block text-zinc-400">
                  View zoom %
                  <input
                    type="range"
                    min={50}
                    max={200}
                    value={Math.round(viewZoom * 100)}
                    onChange={(e) => setViewZoom(Number(e.target.value) / 100)}
                    className="mt-1 w-full accent-teal-500"
                  />
                </label>
                {active && (
                  <>
                    <p className="font-semibold text-zinc-100">{active.slot_name}</p>
                    <p className="rounded border border-zinc-700 bg-zinc-950/50 p-2 text-[11px] text-zinc-400">
                      {active.instruction_text || "No instruction text"}
                    </p>
                    <label className="block text-zinc-400">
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
                        className="mt-1 w-full accent-teal-500"
                      />
                    </label>
                  </>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
