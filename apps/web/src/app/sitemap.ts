import type { MetadataRoute } from "next";
import type { TitleSummary } from "@ott/shared";
import { FEATURES, SITE } from "@/lib/site";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

// Rebuilt at most once an hour, so crawlers don't wake the API on every hit.
export const revalidate = 3600;

/** Every published title, a page of 100 at a time. Empty if the API is asleep or down. */
async function allTitles(): Promise<TitleSummary[]> {
  const out: TitleSummary[] = [];
  try {
    for (let offset = 0; offset < 5000; offset += 100) {
      const res = await fetch(`${API_URL}/catalog/titles?limit=100&offset=${offset}`, {
        signal: AbortSignal.timeout(20_000),
        next: { revalidate },
      });
      if (!res.ok) break;
      const page = (await res.json()) as { total: number; items: TitleSummary[] };
      out.push(...page.items);
      if (out.length >= page.total || page.items.length === 0) break;
    }
  } catch {
    // The static pages below are still worth serving.
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = (path: string) => `${SITE.url}${path}`;
  const titles = await allTitles();
  return [
    { url: u("/"), changeFrequency: "daily", priority: 1 },
    ...(FEATURES.openingNights ? [{ url: u("/opening"), changeFrequency: "daily" as const, priority: 0.8 }] : []),
    ...(FEATURES.boxOffice ? [{ url: u("/box-office"), changeFrequency: "daily" as const, priority: 0.6 }] : []),
    { url: u("/search"), changeFrequency: "weekly", priority: 0.5 },
    ...(FEATURES.snacks ? [{ url: u("/snacks"), changeFrequency: "weekly" as const, priority: 0.4 }] : []),
    { url: u("/cinema"), changeFrequency: "daily", priority: 0.3 },
    ...titles.map((t) => ({ url: u(`/title/${t.slug}`), changeFrequency: "weekly" as const, priority: 0.9 })),
    ...["/terms", "/privacy", "/refunds", "/shipping", "/contact"].map((p) => ({ url: u(p), changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
