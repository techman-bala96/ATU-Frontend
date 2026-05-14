"use client";

import { useEffect, useRef } from "react";
import { Canvas, FabricImage, Rect } from "fabric";

import type { Slot } from "@/lib/api";

type Props = {
  imageUrl: string;
  slots: Slot[];
  canvasWidth: number;
  canvasHeight: number;
  className?: string;
};

export default function FabricBlueprintPreview({
  imageUrl,
  slots,
  canvasWidth,
  canvasHeight,
  className = "",
}: Props) {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);

  useEffect(() => {
    if (!canvasElRef.current) return;
    const fabricCanvas = new Canvas(canvasElRef.current, {
      selection: false,
      preserveObjectStacking: true,
    });
    fabricRef.current = fabricCanvas;
    return () => {
      fabricCanvas.dispose();
      fabricRef.current = null;
    };
  }, []);

  useEffect(() => {
    const fabricCanvas = fabricRef.current;
    if (!fabricCanvas) return;

    const fitWidth = 760;
    const ratio = canvasHeight > 0 ? canvasWidth / canvasHeight : 1;
    const width = fitWidth;
    const height = Math.max(Math.round(width / ratio), 1);
    fabricCanvas.setDimensions({ width, height });
    fabricCanvas.clear();

    const sx = width / canvasWidth;
    const sy = height / canvasHeight;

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

        const sorted = [...slots].sort((a, b) => (a.z_index ?? 0) - (b.z_index ?? 0));
        sorted.forEach((slot) => {
          const rect = new Rect({
            left: slot.bbox.x * sx,
            top: slot.bbox.y * sy,
            width: slot.bbox.w * sx,
            height: slot.bbox.h * sy,
            stroke: "#34d399",
            strokeWidth: 2,
            fill: "rgba(52, 211, 153, 0.18)",
            selectable: false,
            evented: false,
          });
          fabricCanvas.add(rect);
        });
        fabricCanvas.renderAll();
      })
      .catch(() => {
        // Keep canvas blank if image fails.
      });
  }, [imageUrl, slots, canvasWidth, canvasHeight]);

  return (
    <div className={`overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 ${className}`}>
      <canvas ref={canvasElRef} />
    </div>
  );
}
