const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  // Prefer dedicated admin token, but fall back to main app token so we don't need a separate login UI.
  return (
    localStorage.getItem("album_admin_token") ||
    localStorage.getItem("album_builder_token")
  );
}

export async function listTemplates(params?: { event_type_id?: number; orientation?: string }) {
  const q = new URLSearchParams(params as Record<string, string>).toString();
  const url = `${API_BASE}/templates/${q ? `?${q}` : ""}`;
  const r = await fetch(url, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export async function createTemplate(body: {
  event_type_id: number;
  orientation: string;
  sheet_size?: string;
  template_json: Record<string, unknown>;
  preview_image_url?: string;
  version?: string;
  is_public?: boolean;
}) {
  const r = await fetch(`${API_BASE}/templates/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export async function getEventTypes() {
  const r = await fetch(`${API_BASE}/event-types/`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

/** Upload template as JPEG or PNG (300 DPI recommended for print). Returns composite_url + frames (grey slots detected). */
export async function uploadTemplateImage(file: File): Promise<any> {
  const form = new FormData();
  form.append("file", file);
  const r = await fetch(`${API_BASE}/templates/import-image`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getToken()}` },
    body: form,
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
