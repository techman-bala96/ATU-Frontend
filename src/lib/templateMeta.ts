/** Event types offered in the catalog browse funnel. */
export const EVENT_OPTIONS = ["Anniversary", "Wedding", "Birthday", "Puberty"];

/** Style family after event — Traditional vs Candid album looks. */
export const STYLE_FAMILY_OPTIONS = [
  { value: "traditional", label: "Traditional" },
  { value: "candid", label: "Candid" },
] as const;

export type StyleFamilyValue = (typeof STYLE_FAMILY_OPTIONS)[number]["value"];

/**
 * Sheet sizes for browse. Known Drive pack `15x28` is first;
 * legacy orientation sizes retained until packs catch up.
 */
export const SHEET_SIZE_OPTIONS = ["15x28", "14x11", "10x8", "8x10", "11x14", "5x7"] as const;

/** Resolution (dpi) facets — known real PSD pack is 300. */
export const RESOLUTION_DPI_OPTIONS = [300, 150] as const;

/** Color bit-depth facets — known real PSD pack is 16-bit RGB. */
export const BIT_DEPTH_OPTIONS = [16, 8] as const;

/** Upload form: orientation still required by current ATU upload API. */
export const ORIENTATION_OPTIONS = ["Landscape", "Portrait"];

export const SHEET_BY_ORIENTATION: Record<string, string[]> = {
  Landscape: ["15x28", "14x11", "10x8", "8x10"],
  Portrait: ["8x10", "5x7", "11x14"],
};

/** Upload form style_type — prefer Traditional / Candid; keep legacy labels for older packs. */
export const STYLE_OPTIONS = ["Traditional", "Candid", "Traditional Candid", "Modern", "Classic"];

export function styleFamilyLabel(value: string): string {
  const hit = STYLE_FAMILY_OPTIONS.find((o) => o.value === value.toLowerCase());
  if (hit) return hit.label;
  if (value.toLowerCase() === "candy") return "Candid";
  return value;
}
