import type { TemplateRecord } from "@/lib/api";
import { EVENT_SHELF } from "@/lib/templateMeta";

function makeGambit(
  eventType: string,
  family: "candid" | "traditional",
  index: number,
  sheetSize = "15x28",
  bitDepth: 8 | 16 = 16,
  dpi = 300,
  orientation: "Landscape" | "Portrait" = "Landscape",
): TemplateRecord {
  const landscape = orientation === "Landscape";
  return {
    id: `demo-${eventType.toLowerCase().replace(/\s+/g, "-")}-${family}-${orientation.toLowerCase()}-${index}`,
    event_type: eventType,
    orientation,
    sheet_size: sheetSize,
    style_type: family === "candid" ? "Candid" : "Traditional",
    style_family: family,
    resolution_dpi: dpi,
    bit_depth: bitDepth,
    color_mode: "RGB",
    folder_path: "demo",
    preview_url: "",
    blueprint_path: "",
    canvas_width: landscape ? 8400 : 4500,
    canvas_height: landscape ? 4500 : 8400,
    created_at: "2026-12-02T00:00:00Z",
  };
}

export const DEMO_GAMBITS: TemplateRecord[] = EVENT_SHELF.flatMap((event, eventIndex) => {
  const candid = Array.from({ length: 3 }, (_, i) =>
    makeGambit(event.name, "candid", i + 1, i === 2 ? "14x11" : "15x28", i === 1 ? 8 : 16),
  );
  const traditional = Array.from({ length: 3 }, (_, i) =>
    makeGambit(event.name, "traditional", i + 1, i === 0 ? "15x28" : "10x8", 16, i === 2 ? 150 : 300),
  );
  const portraitCandid = makeGambit(event.name, "candid", 1, "8x10", 16, 300, "Portrait");
  const portraitTrad = makeGambit(event.name, "traditional", 1, "11x14", 16, 300, "Portrait");
  // also seed plain Wedding for home defaults
  if (eventIndex === 0) {
    return [
      ...candid,
      ...traditional,
      portraitCandid,
      portraitTrad,
      makeGambit("Wedding", "candid", 1),
      makeGambit("Wedding", "traditional", 1),
    ];
  }
  return [...candid, ...traditional, portraitCandid, portraitTrad];
});

export function demoGambitsForEvent(eventType: string): TemplateRecord[] {
  const exact = DEMO_GAMBITS.filter((g) => g.event_type === eventType);
  if (exact.length > 0) return exact;
  return DEMO_GAMBITS.filter((g) => g.event_type === "Wedding Reception");
}
