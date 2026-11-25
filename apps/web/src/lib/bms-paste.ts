/**
 * Reads showtimes out of text copied from a BookMyShow buy-tickets page
 * (select all → copy → paste). BookMyShow has no public API, so staff paste
 * the page and check the preview before saving.
 *
 * The copied text is loose: a film name line (often with a rating such as
 * "(UA13+)"), language/format lines ("Hindi, 2D"), then times ("10:30 AM"),
 * mixed with labels like "Filling fast". Anything we can't place is skipped.
 */

export interface PastedShow {
  filmName: string;
  language: string | null;
  format: string;
  /** "HH:MM", 24-hour, cinema local time. */
  time: string;
}

const LANGUAGES = [
  "Mizo", "English", "Hindi", "Tamil", "Telugu", "Malayalam", "Kannada", "Bengali", "Assamese",
  "Manipuri", "Nepali", "Punjabi", "Marathi", "Gujarati", "Odia", "Korean", "Japanese", "Chinese",
];
const FORMATS = ["2D", "3D", "4DX", "IMAX 2D", "IMAX 3D", "IMAX", "ICE", "MX4D", "SCREENX", "DOLBY"];

const TIME = /\b(\d{1,2})[:.](\d{2})\s*([AaPp])\.?[Mm]?\.?(?![a-z])|\b(\d{1,2})[:.](\d{2})\b/g;
// Ratings: (U), (A), (UA), (U/A), (UA13+), (U/A 16+)…
const RATING = /\s*[([]\s*(?:U\/?A|UA|U|A|S)\s*(?:\d{1,2}\+?)?\s*[)\]]\s*/gi;
const NOISE = [
  /^(filling fast|almost full|sold out|available|fast filling|cancell?ation (available|not available)|non[- ]cancell?able)$/i,
  /^(book tickets?|info|more info|details|movie details|subtitles?|sort by|filter|filters|price range|show timings?|preferred time)$/i,
  /^(morning|afternoon|evening|night|late night)\b/i,
  /^(today|tomorrow|mon|tue|wed|thu|fri|sat|sun)\b/i,
  /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s*\d{0,4}$/i,
  /^\d{1,2}\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*/i,
  /^\d{1,3}$/,
  /₹|rs\.?\s*\d/i,
  /bookmyshow|remphamly cinema|aizawl|privacy|terms|copyright|download the app|sign in|^©/i,
  /^(m-ticket|food & beverage|f&b|parking|wheelchair|recliner|dolby atmos)$/i,
];

function asTime(h: number, m: number, ampm?: string) {
  if (m > 59) return null;
  if (ampm) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (ampm.toLowerCase() === "p" ? 12 : 0);
  } else if (h > 23) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Language and/or format named on a line that is only that ("Hindi, 2D", "ENGLISH - 3D"). */
function langFormat(line: string) {
  let rest = ` ${line.toUpperCase()} `;
  let language: string | null = null;
  let format: string | null = null;
  for (const l of LANGUAGES) {
    if (rest.includes(` ${l.toUpperCase()}`)) { language ??= l; rest = rest.replace(l.toUpperCase(), " "); }
  }
  for (const f of FORMATS) {
    if (rest.includes(f)) { format ??= f === "DOLBY" ? "Dolby" : f; rest = rest.replace(f, " "); }
  }
  // Only a language/format line if nothing but separators is left over.
  if ((language || format) && /^[\s,|·•\-/()]*$/.test(rest)) return { language, format };
  return null;
}

export function parseBmsPaste(text: string): PastedShow[] {
  const shows: PastedShow[] = [];
  const seen = new Set<string>();
  let current: { filmName: string; language: string | null; format: string } | null = null;
  let candidate: { filmName: string; language: string | null; format: string | null } | null = null;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;

    const times = [...line.matchAll(TIME)]
      .map((m) => (m[1] ? asTime(+m[1], +m[2], m[3]) : asTime(+m[4], +m[5])))
      .filter((t): t is string => !!t);
    if (times.length) {
      if (candidate) {
        current = { filmName: candidate.filmName, language: candidate.language, format: candidate.format ?? "2D" };
        candidate = null;
      }
      if (!current) continue;
      // A time line can carry its own language/format ("ENGLISH 2D 09:00 AM").
      const lf = langFormat(line.replace(TIME, " "));
      if (lf?.language && !current.language) current.language = lf.language;
      for (const time of times) {
        const show = { ...current, ...(lf?.format && { format: lf.format }), time };
        const key = `${show.filmName}|${show.format}|${time}`;
        if (!seen.has(key)) { seen.add(key); shows.push(show); }
      }
      continue;
    }

    const lf = langFormat(line);
    if (lf) {
      // Belongs to the film just named, or else to the one whose times are being read.
      const target = candidate ?? current;
      if (target) {
        if (lf.language) target.language = lf.language;
        if (lf.format) target.format = lf.format;
      }
      continue;
    }

    if (NOISE.some((r) => r.test(line))) continue;
    const name = line.replace(RATING, " ").replace(/\s+/g, " ").trim();
    if (name.length < 2 || name.length > 120 || !/[a-z]/i.test(name)) continue;
    candidate = { filmName: name, language: null, format: null };
  }
  return shows;
}
