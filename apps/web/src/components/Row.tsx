import Link from "next/link";
import type { CatalogRow, TitleSummary } from "@ott/shared";
import { formatInr } from "@/lib/format";

/** `progress` (0–1) draws a bar under the poster for something the viewer has started. */
export function PosterCard({ title, rank, progress }: { title: TitleSummary; rank?: number; progress?: number }) {
  return (
    <Link href={`/title/${title.slug}`} className="group relative block shrink-0">
      {rank !== undefined && (
        <span className="pointer-events-none absolute bottom-10 -left-3 z-10 font-cond text-[110px] leading-none font-light text-transparent [-webkit-text-stroke:1.5px_var(--color-ink)] max-sm:text-[80px]">
          {rank}
        </span>
      )}
      <div className={`poster ${rank !== undefined ? "ml-10 max-sm:ml-7" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={title.posterUrl} alt="" loading="lazy" />
        {title.type === "SERIES" && <span className="chip absolute top-2.5 left-2.5 bg-[rgba(31,38,41,.7)] backdrop-blur">Series</span>}
        {progress !== undefined && (
          <span className="absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-full bg-white/25">
            <span className="block h-full rounded-full bg-ink" style={{ width: `${Math.min(1, progress) * 100}%` }} />
          </span>
        )}
      </div>
      <div className={`mt-3 ${rank !== undefined ? "ml-10 max-sm:ml-7" : ""}`}>
        <h3 className="font-cond truncate text-[13.5px] leading-tight font-medium tracking-[.1em] uppercase sm:text-[17px] sm:tracking-[.14em]">{title.name}</h3>
        <p className="text-[12px] text-ink-3 sm:text-[13px]">
          {title.year} · {formatInr(title.pricePaise)}
        </p>
      </div>
    </Link>
  );
}

export function Row({ row }: { row: CatalogRow }) {
  return (
    <section className="mt-14" aria-label={row.label}>
      <h2 className="headline gutter mb-5 text-[22px] sm:text-[30px]">{row.label}</h2>
      {/* Phones: three posters per screen (ranked rows two and a bit, to fit the numbers). */}
      <div
        className={`gutter no-scrollbar flex gap-3 overflow-x-auto pb-2 sm:gap-4 sm:[&>*]:w-[200px] lg:[&>*]:w-[220px] ${
          row.ranked ? "[&>*]:w-[40vw]" : "[&>*]:w-[29vw]"
        }`}
      >
        {row.titles.map((t, i) => (
          <PosterCard key={t.id} title={t} rank={row.ranked ? i + 1 : undefined} />
        ))}
      </div>
    </section>
  );
}
