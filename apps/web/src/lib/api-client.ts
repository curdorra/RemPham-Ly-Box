"use client";

import type { ApiError } from "@ott/shared";

export class ClientApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

/** Browser-side call through the /api rewrite (same-origin, cookie included). */
export async function api<T = void>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.body ? "POST" : "GET"),
    headers: init.body ? { "content-type": "application/json" } : undefined,
    body: init.body ? JSON.stringify(init.body) : undefined,
    credentials: "same-origin",
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (data as ApiError | null)?.error;
    throw new ClientApiError(res.status, err?.code ?? "error", err?.message ?? "Request failed", err?.details);
  }
  return data as T;
}

/** Vercel refuses request bodies over 4.5 MB. */
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** Re-encodes an image that is too big to send, shrinking it only as far as needed. */
async function fitImage(file: File): Promise<Blob> {
  if (file.size <= MAX_IMAGE_BYTES || !file.type.startsWith("image/")) return file;
  const image = await createImageBitmap(file).catch(() => {
    throw new ClientApiError(415, "unreadable_image", "Couldn't read that image. Try a JPEG or PNG.");
  });
  try {
    for (const longest of [3840, 2560, 1920]) {
      const scale = Math.min(1, longest / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
      // Safari can't write WebP and returns a PNG instead; the Blob's own type is what gets sent.
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.9));
      if (blob && blob.size <= MAX_IMAGE_BYTES) return blob;
    }
  } finally {
    image.close();
  }
  throw new ClientApiError(413, "image_too_big", "That image is too big. Use one under 4 MB.");
}

/** Uploads artwork (staff only) and returns the URL to store. */
export async function uploadImage(file: File, kind: "poster" | "backdrop" | "still"): Promise<string> {
  const image = await fitImage(file);
  const res = await fetch(`/api/admin/uploads?kind=${kind}`, {
    method: "POST",
    headers: { "content-type": image.type },
    body: image,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (data as ApiError | null)?.error;
    throw new ClientApiError(res.status, err?.code ?? "error", err?.message ?? "Upload failed");
  }
  return (data as { url: string }).url;
}

/** Sends a text file (e.g. subtitles) as the raw body of a PUT and returns the JSON reply. */
export async function putText<T>(path: string, text: string): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: "PUT",
    headers: { "content-type": "text/plain; charset=utf-8" },
    body: text,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (data as ApiError | null)?.error;
    throw new ClientApiError(res.status, err?.code ?? "error", err?.message ?? "Upload failed");
  }
  return data as T;
}
