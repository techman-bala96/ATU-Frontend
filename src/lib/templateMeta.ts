/** Indian occasions — v2 design proof event shelf. */
export const EVENT_OPTIONS = [
  "Wedding Reception",
  "Engagement",
  "Valaikappu",
  "Baby Shower",
  "Birthday",
  "Upanayanam",
  "Housewarming",
  "Corporate",
  "Wedding",
  "Haldi",
  "Mehendi",
  "Sangeet",
  "Muhurtham",
  "Naming Ceremony",
  "Puberty",
  "Thread Ceremony",
  "Anniversary",
  "Retirement",
] as const;

export const EVENT_SHELF = [
  { name: "Wedding Reception", blurb: "Grand entry · reception stage" },
  { name: "Engagement", blurb: "Ring · portraits · family" },
  { name: "Valaikappu", blurb: "Bangles · blessings" },
  { name: "Baby Shower", blurb: "Cradle · family moments" },
  { name: "Birthday", blurb: "Cake · guests · joy" },
  { name: "Upanayanam", blurb: "Sacred thread · ritual" },
  { name: "Housewarming", blurb: "Grihapravesam · doorway" },
  { name: "Corporate", blurb: "Stage · team · brand" },
] as const;

export const STYLE_FAMILY_OPTIONS = [
  { value: "traditional", label: "Traditional" },
  { value: "candid", label: "Candid" },
  { value: "traditional_candid", label: "Traditional + Candid" },
] as const;

export type StyleFamilyValue = (typeof STYLE_FAMILY_OPTIONS)[number]["value"];

export const SHEET_SIZE_OPTIONS = ["15x28", "14x11", "10x8", "8x10", "11x14", "5x7"] as const;
export const RESOLUTION_DPI_OPTIONS = [300, 150] as const;
export const BIT_DEPTH_OPTIONS = [16, 8] as const;

export const ORIENTATION_OPTIONS = ["Landscape", "Portrait"];

export const SHEET_BY_ORIENTATION: Record<string, string[]> = {
  Landscape: ["15x28", "14x11", "10x8", "8x10"],
  Portrait: ["8x10", "5x7", "11x14"],
};

export const STYLE_OPTIONS = ["Traditional", "Candid", "Traditional + Candid", "Traditional Candid", "Modern", "Classic"];

export const PRODUCT_BRAND = "Album Generation Intelligence";

/** Locked print defaults from design proof. */
export const DEFAULT_ORIENTATION = "Landscape";
export const DEFAULT_SHEET_SIZE = "15x28";
export const DEFAULT_DPI = "300";
export const DEFAULT_BIT_DEPTH = "16";

export function styleFamilyLabel(value: string): string {
  const slug = value.toLowerCase().replace(/[\s+]+/g, "_").replace(/_+/g, "_");
  const hit = STYLE_FAMILY_OPTIONS.find((o) => o.value === slug || o.value === value.toLowerCase());
  if (hit) return hit.label;
  if (slug === "candy") return "Candid";
  if (slug.includes("traditional") && slug.includes("candid")) return "Traditional + Candid";
  return value;
}

/** Whether a resolved gambit family matches the selected look filter. */
export function styleFamilyMatches(selected: string, itemFamily: string): boolean {
  const sel = selected.toLowerCase();
  const fam = itemFamily.toLowerCase();
  if (!sel) return true;
  if (sel === "traditional_candid" || sel === "traditional+candid") {
    return fam === "traditional" || fam === "candid" || fam === "traditional_candid";
  }
  return fam === sel;
}

export function formatSheetSize(value: string): string {
  return value.replace(/x/gi, "×");
}
