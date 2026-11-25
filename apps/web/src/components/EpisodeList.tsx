"use client";

import Link from "next/link";
import { useState } from "react";
import type { Season } from "@ott/shared";
import { formatDuration } from "@/lib/format";

export function EpisodeList({ titleId, seasons }: { titleId: string; seasons: Season[] }) {
  const [seasonId, setSeasonId] = useState(seasons[0]?.id);
  const season = seasons.find((s) => s.id === seasonId) ?? seasons[0];
  if (!season) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="headline text-[26px]">Episodes</h2>
        {seasons.length > 1 && (
          <select
            value={season.id}
            onChange={(e) => setSeasonId(e.target.value)}
            className="field h-10 w-auto"
          >
            {seasons.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <ol className="divide-y divide-[var(--line)]">
        {season.episodes.map((ep) => (
          <li key={ep.id}>
            <Link href={`/watch/${titleId}?episode=${ep.id}`} className="flex gap-3 rounded-lg py-4 hover:bg-[var(--gold-soft)] sm:gap-4">
              <span className="hidden w-8 shrink-0 pt-5 text-center text-3xl text-gold display sm:block">{ep.number}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ep.thumbnailUrl} alt="" loading="lazy" className="aspect-video w-32 shrink-0 rounded bg-[var(--gold-soft)] object-cover sm:w-40" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2">
                  <p className="text-[15px] font-semibold sm:text-[17px]">
                    <span className="text-ink-3 sm:hidden">{ep.number}. </span>
                    {ep.name}
                  </p>
                  <span className="shrink-0 text-sm text-ink-3">{formatDuration(ep.durationSec)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-ink-3">{ep.synopsis}</p>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
