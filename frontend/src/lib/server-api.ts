/** Server-side API helpers for metadata generation (no auth required for public data). */

function getApiBaseUrl(): string | null {
  // In Docker, INTERNAL_API_URL reaches the backend directly (http://backend:4000/api).
  return process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_BASE_URL ?? null;
}

export async function fetchPublicNewsById(id: string) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) return null;

  try {
    const res = await fetch(`${baseUrl}/news/${id}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

/**
 * One published report and up to three related ones, for /products/reports/[slug].
 * Not cached, so a report saved in the admin shows at once. Returns null when it is missing or unpublished.
 */
export async function fetchPublicReport(slug: string) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !/^[a-z0-9-]{1,160}$/.test(slug)) return null;

  try {
    const res = await fetch(`${baseUrl}/reports/item/${slug}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.data) return null;
    return {
      report: json.data as import("@/redux/types/report").ReportDetail,
      related: (json.related ?? []) as import("@/redux/types/report").ReportListItem[],
    };
  } catch {
    return null;
  }
}

/**
 * One published publication and up to four others from its series, for /products/publications/[slug].
 * Not cached, so a title saved in the admin shows at once. Returns null when it is missing or unpublished.
 */
export async function fetchPublicPublication(slug: string) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl || !/^[a-z0-9-]{1,160}$/.test(slug)) return null;

  try {
    const res = await fetch(`${baseUrl}/publications/item/${slug}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.data) return null;
    return {
      publication: json.data as import("@/components/pages/publications/PublicationDetailView").PublicationDetail,
      related: (json.related ?? []) as import("@/redux/types/publication").Publication[],
    };
  } catch {
    return null;
  }
}

/** Extract plain text from a Quill Delta JSON object. */
export function deltaToPlainText(delta: unknown): string {
  if (!delta || typeof delta !== "object" || !("ops" in delta)) return "";
  const ops = (delta as { ops: unknown[] }).ops;
  if (!Array.isArray(ops)) return "";
  return ops
    .filter((op) => op && typeof op === "object" && "insert" in op && typeof (op as { insert: unknown }).insert === "string")
    .map((op) => (op as { insert: string }).insert)
    .join("")
    .trim();
}
