const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export type SlotBrief = {
  scene_type?: string | null;
  chapter?: string | null;
  must_include_roles?: string[];
  must_exclude_roles?: string[];
  min_faces?: number | null;
  max_faces?: number | null;
  pose_type?: string | null;
  required_objects?: string[];
  free_text?: string | null;
  raw_layer_name?: string | null;
  source?: string | null;
};

export type Slot = {
  slot_name: string;
  bbox: { x: number; y: number; w: number; h: number };
  bbox_norm?: { x: number; y: number; w: number; h: number } | null;
  instruction_text?: string | null;
  slot_brief?: SlotBrief | null;
  mask_type: string;
  vector_path?: unknown[] | null;
  mask_path?: string | null;
  transform_matrix?: number[] | null;
  z_index: number;
  blend_mode?: string | null;
  overlaps_with?: string[];
};

export type TemplateRecord = {
  id: string;
  event_type: string;
  orientation: string;
  sheet_size: string;
  style_type: string;
  /** Catalog style family — traditional | candid | traditional_candid (preferred over style_type when present). */
  style_family?: string | null;
  /** Print resolution from PSD metadata. */
  resolution_dpi?: number | null;
  /** Color bit depth from PSD metadata (e.g. 8 or 16). */
  bit_depth?: number | null;
  /** Color mode from PSD (e.g. RGB). */
  color_mode?: string | null;
  folder_path: string;
  preview_url: string;
  blueprint_path: string;
  canvas_width: number;
  canvas_height: number;
  created_at: string;
};

export type TemplateDetail = TemplateRecord & {
  slots: Slot[];
};

export type TemplateListParams = {
  event_type?: string;
  /** Preferred catalog filter: traditional | candid | traditional_candid. */
  style_family?: string;
  sheet_size?: string;
  resolution_dpi?: number | string;
  bit_depth?: number | string;
  /** Legacy filters (upload / older APIs). */
  orientation?: string;
  style_type?: string;
};

function parseError(text: string): string {
  try {
    const parsed = JSON.parse(text) as { detail?: string };
    return parsed.detail || text;
  } catch {
    return text;
  }
}

export async function listTemplates(params?: TemplateListParams): Promise<TemplateRecord[]> {
  const query = new URLSearchParams();
  if (params?.event_type) query.set("event_type", params.event_type);
  if (params?.style_family) query.set("style_family", params.style_family);
  if (params?.sheet_size) query.set("sheet_size", params.sheet_size);
  if (params?.resolution_dpi != null && params.resolution_dpi !== "") {
    query.set("resolution_dpi", String(params.resolution_dpi));
  }
  if (params?.bit_depth != null && params.bit_depth !== "") {
    query.set("bit_depth", String(params.bit_depth));
  }
  if (params?.orientation) query.set("orientation", params.orientation);
  if (params?.style_type) query.set("style_type", params.style_type);

  const qs = query.toString();
  const url = `${API_BASE}/templates/${qs ? `?${qs}` : ""}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(parseError(await response.text()));
  return response.json();
}

export async function getTemplate(id: string): Promise<TemplateDetail> {
  const response = await fetch(`${API_BASE}/templates/${id}`);
  if (!response.ok) throw new Error(parseError(await response.text()));
  return response.json();
}

export async function uploadTemplatePsd(input: {
  event_type: string;
  orientation: string;
  sheet_size: string;
  style_type: string;
  file: File;
}): Promise<TemplateDetail> {
  const form = new FormData();
  form.append("event_type", input.event_type);
  form.append("orientation", input.orientation);
  form.append("sheet_size", input.sheet_size);
  form.append("style_type", input.style_type);
  form.append("template_file", input.file);

  const response = await fetch(`${API_BASE}/templates/upload`, {
    method: "POST",
    body: form,
  });
  if (!response.ok) throw new Error(parseError(await response.text()));
  return response.json();
}

export async function updateTemplateSlotInstruction(
  templateId: string,
  slotName: string,
  instructionText: string,
): Promise<Slot> {
  const response = await fetch(
    `${API_BASE}/templates/${templateId}/slots/${encodeURIComponent(slotName)}/instruction`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instruction_text: instructionText }),
    },
  );
  if (!response.ok) throw new Error(parseError(await response.text()));
  return response.json();
}

export async function deleteTemplate(templateId: string): Promise<{ message: string; template_id: string }> {
  const response = await fetch(`${API_BASE}/templates/${templateId}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error(parseError(await response.text()));
  return response.json();
}

/** Resolve style_family slug: traditional | candid | traditional_candid. */
export function resolveStyleFamily(tpl: TemplateRecord): string {
  if (tpl.style_family) {
    const slug = tpl.style_family.toLowerCase().replace(/[\s+]+/g, "_");
    if (slug === "candy") return "candid";
    if (slug.includes("traditional") && slug.includes("candid")) return "traditional_candid";
    return slug;
  }
  const raw = (tpl.style_type || "").toLowerCase();
  if (raw.includes("traditional") && (raw.includes("candid") || raw.includes("candy"))) {
    return "traditional_candid";
  }
  if (raw.includes("candy") || raw.includes("candid")) return "candid";
  if (raw.includes("traditional")) return "traditional";
  return (tpl.style_type || "").toLowerCase() || "—";
}
