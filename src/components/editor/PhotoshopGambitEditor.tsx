"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, FabricImage, Rect, Textbox, type FabricObject } from "fabric";

import type { Slot, TemplateDetail } from "@/lib/api";
import { formatSheetSize, styleFamilyLabel } from "@/lib/templateMeta";
import { resolveStyleFamily } from "@/lib/api";

type Tool = "select" | "pan" | "text" | "rect" | "hand";

type Props = {
  template: TemplateDetail;
  instructionDrafts: Record<string, string>;
  onInstructionChange: (slotName: string, value: string) => void;
  onSaveInstruction: (slotName: string) => void;
  savingSlot: string | null;
};

export default function PhotoshopGambitEditor({
  template,
  instructionDrafts,
  onInstructionChange,
  onSaveInstruction,
  savingSlot,
}: Props) {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [zoom, setZoom] = useState(1);
  const [activeSlot, setActiveSlot] = useState<string | null>(template.slots[0]?.slot_name ?? null);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [status, setStatus] = useState("Ready");

  const family = styleFamilyLabel(resolveStyleFamily(template));
  const layers = useMemo(
    () => [...template.slots].sort((a, b) => (b.z_index ?? 0) - (a.z_index ?? 0)),
    [template.slots],
  );

  useEffect(() => {
    if (!canvasElRef.current) return;
    const fabricCanvas = new Canvas(canvasElRef.current, {
      selection: true,
      preserveObjectStacking: true,
      backgroundColor: "#1a1714",
    });
    fabricRef.current = fabricCanvas;

    const onModified = () => {
      const json = JSON.stringify(fabricCanvas.toJSON());
      setHistory((prev) => {
        const next = prev.slice(0, historyIndex + 1);
        next.push(json);
        return next.slice(-40);
      });
      setHistoryIndex((idx) => Math.min(idx + 1, 39));
      setStatus("Spread edited");
    };
    fabricCanvas.on("object:modified", onModified);

    return () => {
      fabricCanvas.off("object:modified", onModified);
      fabricCanvas.dispose();
      fabricRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const fabricCanvas = fabricRef.current;
    if (!fabricCanvas) return;

    const maxW = Math.min(980, typeof window !== "undefined" ? window.innerWidth - 380 : 980);
    const ratio = template.canvas_height > 0 ? template.canvas_width / template.canvas_height : 16 / 9;
    const width = Math.max(480, maxW);
    const height = Math.max(Math.round(width / ratio), 240);
    fabricCanvas.setDimensions({ width, height });
    fabricCanvas.clear();
    fabricCanvas.backgroundColor = "#1a1714";

    const sx = width / Math.max(template.canvas_width, 1);
    const sy = height / Math.max(template.canvas_height, 1);

    const addSlots = () => {
      const sorted = [...template.slots].sort((a, b) => (a.z_index ?? 0) - (b.z_index ?? 0));
      sorted.forEach((slot) => {
        const rect = new Rect({
          left: slot.bbox.x * sx,
          top: slot.bbox.y * sy,
          width: slot.bbox.w * sx,
          height: slot.bbox.h * sy,
          stroke: "#d0ae6e",
          strokeWidth: 1.5,
          fill: "rgba(208, 174, 110, 0.12)",
          selectable: true,
          evented: true,
          name: slot.slot_name,
        });
        fabricCanvas.add(rect);
      });
      fabricCanvas.renderAll();
      const json = JSON.stringify(fabricCanvas.toJSON());
      setHistory([json]);
      setHistoryIndex(0);
      setStatus("Layers loaded");
    };

    if (template.preview_url) {
      FabricImage.fromURL(template.preview_url, { crossOrigin: "anonymous" })
        .then((img) => {
          img.set({
            left: 0,
            top: 0,
            selectable: false,
            evented: false,
            scaleX: sx,
            scaleY: sy,
            name: "__preview__",
          });
          fabricCanvas.add(img);
          addSlots();
        })
        .catch(() => addSlots());
    } else {
      addSlots();
    }
  }, [template]);

  useEffect(() => {
    const fabricCanvas = fabricRef.current;
    if (!fabricCanvas) return;
    fabricCanvas.isDrawingMode = false;
    fabricCanvas.selection = tool === "select" || tool === "rect" || tool === "text";
    fabricCanvas.defaultCursor = tool === "hand" || tool === "pan" ? "grab" : "default";
    fabricCanvas.forEachObject((obj) => {
      if (obj.name === "__preview__") {
        obj.selectable = false;
        obj.evented = false;
      } else {
        obj.selectable = tool === "select";
        obj.evented = tool === "select";
      }
    });
    fabricCanvas.requestRenderAll();
  }, [tool]);

  useEffect(() => {
    const fabricCanvas = fabricRef.current;
    if (!fabricCanvas) return;
    fabricCanvas.setZoom(zoom);
    fabricCanvas.requestRenderAll();
  }, [zoom]);

  function selectLayer(slotName: string) {
    setActiveSlot(slotName);
    const fabricCanvas = fabricRef.current;
    if (!fabricCanvas) return;
    const obj = fabricCanvas.getObjects().find((o) => o.name === slotName);
    if (obj) {
      fabricCanvas.setActiveObject(obj);
      fabricCanvas.requestRenderAll();
    }
  }

  function addText() {
    const fabricCanvas = fabricRef.current;
    if (!fabricCanvas) return;
    const text = new Textbox("Slot brief", {
      left: 80,
      top: 80,
      width: 220,
      fill: "#f6f0e6",
      fontSize: 18,
      fontFamily: "Georgia, serif",
    });
    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
    fabricCanvas.requestRenderAll();
    setTool("select");
    setStatus("Text layer added");
  }

  function addRect() {
    const fabricCanvas = fabricRef.current;
    if (!fabricCanvas) return;
    const rect = new Rect({
      left: 120,
      top: 100,
      width: 180,
      height: 120,
      fill: "rgba(224,122,82,0.18)",
      stroke: "#e07a52",
      strokeWidth: 1.5,
    });
    fabricCanvas.add(rect);
    fabricCanvas.setActiveObject(rect);
    fabricCanvas.requestRenderAll();
    setTool("select");
    setStatus("Shape layer added");
  }

  async function restoreHistory(index: number) {
    const fabricCanvas = fabricRef.current;
    if (!fabricCanvas || index < 0 || index >= history.length) return;
    await fabricCanvas.loadFromJSON(history[index]);
    fabricCanvas.requestRenderAll();
    setHistoryIndex(index);
    setStatus(index < history.length - 1 ? "Undo / redo" : "Latest state");
  }

  function deleteActive() {
    const fabricCanvas = fabricRef.current;
    if (!fabricCanvas) return;
    const active = fabricCanvas.getActiveObjects();
    active.forEach((obj: FabricObject) => {
      if (obj.name !== "__preview__") fabricCanvas.remove(obj);
    });
    fabricCanvas.discardActiveObject();
    fabricCanvas.requestRenderAll();
    setStatus("Layer removed");
  }

  const tools: { id: Tool | "text-action" | "rect-action" | "delete"; label: string }[] = [
    { id: "select", label: "Move" },
    { id: "hand", label: "Hand" },
    { id: "text-action", label: "Type" },
    { id: "rect-action", label: "Frame" },
    { id: "delete", label: "Delete" },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#100e0c] shadow-[0_30px_80px_rgba(0,0,0,0.4)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-3 py-2.5 sm:px-4">
        <div className="min-w-0">
          <p className="truncate font-display text-lg text-[#f7efe2]">
            {template.event_type} · {family}
          </p>
          <p className="truncate text-[11px] text-[var(--muted)]">
            {formatSheetSize(template.sheet_size || "—")}
            {template.resolution_dpi != null ? ` · ${template.resolution_dpi} dpi` : ""}
            {template.bit_depth != null ? ` · ${template.bit_depth}-bit` : ""}
            {` · ${template.canvas_width}×${template.canvas_height}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className="rounded-md border border-[var(--line)] px-2.5 py-1 text-xs text-[#d9d0c2] disabled:opacity-40"
            disabled={historyIndex <= 0}
            onClick={() => void restoreHistory(historyIndex - 1)}
          >
            Undo
          </button>
          <button
            type="button"
            className="rounded-md border border-[var(--line)] px-2.5 py-1 text-xs text-[#d9d0c2] disabled:opacity-40"
            disabled={historyIndex >= history.length - 1}
            onClick={() => void restoreHistory(historyIndex + 1)}
          >
            Redo
          </button>
          <button
            type="button"
            className="rounded-md border border-[var(--line)] px-2.5 py-1 text-xs text-[#d9d0c2]"
            onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}
          >
            −
          </button>
          <span className="min-w-12 text-center text-xs text-[var(--muted)]">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="rounded-md border border-[var(--line)] px-2.5 py-1 text-xs text-[#d9d0c2]"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.1).toFixed(2))))}
          >
            +
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[72px_minmax(0,1fr)_280px]">
        <aside className="flex flex-row gap-1 overflow-x-auto border-b border-white/8 p-2 lg:flex-col lg:overflow-x-visible lg:border-b-0 lg:border-r">
          {tools.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === "text-action") addText();
                else if (item.id === "rect-action") addRect();
                else if (item.id === "delete") deleteActive();
                else setTool(item.id);
              }}
              className={`rounded-md px-2 py-2 text-[11px] font-medium transition ${
                tool === item.id
                  ? "bg-[var(--gold-soft)] text-[#f3e2c0]"
                  : "text-[#cfc4b4] hover:bg-white/5"
              }`}
            >
              {item.label}
            </button>
          ))}
        </aside>

        <div className="min-w-0 overflow-auto bg-[radial-gradient(circle_at_center,rgba(208,174,110,0.05),transparent_55%),#0c0b0a] p-3 sm:p-4">
          <div className="mx-auto w-max max-w-full rounded-md border border-white/10 bg-black/40 p-2 shadow-inner">
            <canvas ref={canvasElRef} />
          </div>
          <p className="mt-2 text-center text-[11px] text-[var(--muted)]">{status}</p>
        </div>

        <aside className="border-t border-white/8 lg:border-l lg:border-t-0">
          <div className="border-b border-white/8 px-3 py-2">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">Layers</p>
          </div>
          <ul className="max-h-56 space-y-1 overflow-y-auto p-2 lg:max-h-[42vh]">
            {layers.map((slot: Slot) => {
              const active = activeSlot === slot.slot_name;
              return (
                <li key={slot.slot_name}>
                  <button
                    type="button"
                    onClick={() => selectLayer(slot.slot_name)}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition ${
                      active ? "bg-[var(--gold-soft)] text-[#f3e2c0]" : "text-[#d9d0c2] hover:bg-white/5"
                    }`}
                  >
                    <span className="truncate">{slot.slot_name}</span>
                    <span className="text-[10px] text-[var(--muted)]">z{slot.z_index}</span>
                  </button>
                </li>
              );
            })}
            {layers.length === 0 ? (
              <li className="px-2 py-3 text-xs text-[var(--muted)]">No PSD slots yet — draw frames or upload a pack.</li>
            ) : null}
          </ul>

          <div className="border-t border-white/8 px-3 py-3">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">Slot brief</p>
            {activeSlot ? (
              <div className="mt-2 space-y-2">
                <p className="text-xs font-medium text-[#f7efe2]">{activeSlot}</p>
                <textarea
                  value={instructionDrafts[activeSlot] || ""}
                  onChange={(e) => onInstructionChange(activeSlot, e.target.value)}
                  rows={4}
                  className="w-full rounded-md border border-[var(--line)] bg-black/40 px-2 py-1.5 text-xs text-[#f0e8dc]"
                  placeholder="Who/what belongs in this PSD slot"
                />
                <button
                  type="button"
                  onClick={() => onSaveInstruction(activeSlot)}
                  disabled={savingSlot === activeSlot || activeSlot.startsWith("demo")}
                  className="rounded-md bg-[#f0e2c4] px-3 py-1.5 text-xs font-semibold text-[#1a140c] disabled:opacity-50"
                >
                  {savingSlot === activeSlot ? "Saving…" : "Save brief"}
                </button>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[var(--muted)]">Select a layer to edit its brief.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
