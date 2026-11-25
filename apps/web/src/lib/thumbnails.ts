/**
 * Scrubber thumbnails: `thumbs.vtt` next to a film's `master.m3u8` maps time
 * ranges to tiles in sprite images (`sprite.jpg#xywh=x,y,w,h`), the format
 * the film packager writes (apps/api/src/lib/thumbnails.ts).
 */

export interface Thumb {
  start: number;
  end: number;
  url: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const stamp = (s: string) => s.split(":").reduce((t, part) => t * 60 + Number(part), 0);

/** Parses the cues. Sprite URLs are resolved against `base` and keep its query (the signed token). */
export function parseThumbsVtt(text: string, base: string): Thumb[] {
  const baseUrl = new URL(base);
  const thumbs: Thumb[] = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*([\d:.]+)\s+-->\s+([\d:.]+)/);
    const target = lines[i + 1]?.trim();
    if (!m || !target) continue;
    const [file, frag] = target.split("#xywh=");
    const box = frag?.split(",").map(Number);
    if (!box || box.length !== 4 || box.some((n) => !Number.isFinite(n))) continue;
    const url = new URL(file, baseUrl);
    // The media Worker checks the folder token on every file, sprites included.
    if (url.origin === baseUrl.origin) for (const [k, v] of baseUrl.searchParams) if (!url.searchParams.has(k)) url.searchParams.set(k, v);
    thumbs.push({ start: stamp(m[1]), end: stamp(m[2]), url: url.toString(), x: box[0], y: box[1], w: box[2], h: box[3] });
  }
  return thumbs;
}

/** `thumbs.vtt` beside the manifest, or null when the film has none (older films, outside streams). */
export async function loadThumbnails(manifestUrl: string): Promise<Thumb[] | null> {
  // Only films we package ourselves live in a films/<slug>/ folder (on the media domain, or
  // /api/uploads/films/ in local dev); don't probe other hosts' streams.
  const manifest = new URL(manifestUrl, location.href);
  if (!/\/films\/[^/]+\/[^/]+\.m3u8$/.test(manifest.pathname)) return null;
  const vtt = new URL("thumbs.vtt", manifest);
  vtt.search = manifest.search;
  try {
    const res = await fetch(vtt);
    if (!res.ok) return null;
    const thumbs = parseThumbsVtt(await res.text(), vtt.toString());
    return thumbs.length ? thumbs : null;
  } catch {
    return null;
  }
}

/** The tile for a moment in the film (cues are in order). */
export function thumbAt(thumbs: Thumb[], sec: number): Thumb | null {
  let lo = 0;
  let hi = thumbs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (sec < thumbs[mid].start) hi = mid - 1;
    else if (sec >= thumbs[mid].end) lo = mid + 1;
    else return thumbs[mid];
  }
  return thumbs.at(sec < 0 ? 0 : -1) ?? null;
}
