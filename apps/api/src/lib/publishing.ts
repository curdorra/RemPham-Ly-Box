import type { RequestHandler } from "express";
import { prisma } from "./db.js";
import { invalidateRecommendations } from "./recommend.js";
import { invalidateSearchIndex } from "./search.js";

const CHECK_EVERY_MS = 60_000;

/** Call after any catalog change so search and recommendations see it now, not in a minute. */
export function catalogChanged() {
  invalidateSearchIndex();
  invalidateRecommendations();
}

/**
 * Publishes drafts whose scheduled time has passed. publishAt is cleared so a
 * later "unpublish" sticks.
 */
export async function publishDueTitles(now = new Date()) {
  const { count } = await prisma.title.updateMany({
    where: { published: false, publishAt: { lte: now } },
    data: { published: true, publishAt: null },
  });
  if (count) catalogChanged();
  return count;
}

let lastCheck = 0;

/**
 * Publishes due films before answering, at most once a minute per server. Tied to visits rather
 * than a timer because the API may run on Vercel, where nothing runs between requests.
 */
export const publishOnVisit: RequestHandler = async (_req, _res, next) => {
  if (Date.now() - lastCheck >= CHECK_EVERY_MS) {
    lastCheck = Date.now();
    await publishDueTitles().catch((e) => console.error("Scheduled publishing failed:", e));
  }
  next();
};
