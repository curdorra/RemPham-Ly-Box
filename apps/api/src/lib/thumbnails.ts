/**
 * Scrubber thumbnails, made in the same ffmpeg run as the HLS ladder: one
 * frame every THUMB.everySec, scaled into a THUMB.w × THUMB.h box and tiled
 * into sprite JPEGs (THUMB.cols × THUMB.rows frames each). `thumbs.vtt` maps
 * each time range to its tile with `#xywh=`; the web player
 * (apps/web/src/lib/thumbnails.ts) reads it.
 */

export const THUMB = { everySec: 10, w: 160, h: 90, cols: 10, rows: 10 } as const;
const PER_SPRITE = THUMB.cols * THUMB.rows;

/** Sprite file names carry the conversion tag, like segments, so a replaced film never reuses one. */
export const spriteName = (tag: string, i: number | "%d") => `thumbs_${tag}_${i}.jpg`;
export const isSprite = (f: string) => /^thumbs_.+\.jpg$/.test(f);

/**
 * The filter_complex branch that turns the first video stream into sprites, output label [thumbs].
 * `select` keeps the first frame and then one every THUMB.everySec (fps=1/10 would emit nothing for
 * clips under 5s). JPEG needs full-range YUV on ffmpeg 7+. `tile` flushes the last, partial sprite.
 */
export const thumbFilter = () =>
  `[v:0]select='isnan(prev_selected_t)+gte(t-prev_selected_t,${THUMB.everySec})',` +
  `scale=${THUMB.w}:${THUMB.h}:force_original_aspect_ratio=decrease:out_range=full,` +
  `pad=${THUMB.w}:${THUMB.h}:(ow-iw)/2:(oh-ih)/2:color=black,tile=${THUMB.cols}x${THUMB.rows},format=yuvj420p[thumbs]`;

const stamp = (sec: number) => {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms / 60_000) % 60);
  const s = Math.floor((ms / 1000) % 60);
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(ms % 1000, 3)}`;
};

/** WebVTT cues for `sprites` sprite files covering `durationSec` of film. */
export function thumbsVtt(durationSec: number, sprites: string[]): string {
  const frames = Math.min(Math.ceil(durationSec / THUMB.everySec), sprites.length * PER_SPRITE);
  const cues = ["WEBVTT", ""];
  for (let i = 0; i < frames; i++) {
    const pos = i % PER_SPRITE;
    const x = (pos % THUMB.cols) * THUMB.w;
    const y = Math.floor(pos / THUMB.cols) * THUMB.h;
    const start = i * THUMB.everySec;
    const end = Math.min(durationSec, start + THUMB.everySec);
    cues.push(`${stamp(start)} --> ${stamp(end)}`, `${sprites[Math.floor(i / PER_SPRITE)]}#xywh=${x},${y},${THUMB.w},${THUMB.h}`, "");
  }
  return cues.join("\n");
}
