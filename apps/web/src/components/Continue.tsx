import Link from "next/link";
import type { ContinueWatchingItem } from "@ott/shared";

/**
 * Films and episodes the viewer has started: a wide-card row on Home and
 * full-width progress rows on My List. Resumes straight into the player when
 * the viewer still holds a ticket, otherwise opens the title page to book.
 */

interface Labels {
  continueWatching: string;
  left: string;
  resume: string;
}

const fraction = (i: ContinueWatchingItem) => (i.durationSec > 0 ? Math.min(1, Math.max(0, i.positionSec / i.durationSec)) : 0);

function timeLeft(i: ContinueWatchingItem, left: string) {
  const mins = Math.max(1, Math.round((i.durationSec - i.positionSec) / 60));
  const h = Math.floor(mins / 60);
  return `${h ? `${h}h ${mins % 60}m` : `${mins} min`} ${left}`;
}

const episodeLine = (i: ContinueWatchingItem) => (i.episode ? `S${i.episode.seasonNumber}:E${i.episode.number} · ${i.episode.name}` : null);

function href(i: ContinueWatchingItem, playable: Set<string>) {
  if (!playable.has(i.title.id)) return `/title/${i.title.slug}`;
  return `/watch/${i.title.id}${i.episode ? `?episode=${i.episode.id}` : ""}`;
}

function Still({ item }: { item: ContinueWatchingItem }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.episode?.thumbnailUrl || item.title.backdropUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(20,25,27,.7),transparent_55%)]" />
      <span className="absolute top-1/2 left-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/45 opacity-90 backdrop-blur transition-transform group-hover:scale-110 group-focus-visible:scale-110">
        <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M7 4.5v15l13-7.5z" />
        </svg>
      </span>
    </>
  );
}

function Bar({ item, className = "" }: { item: ContinueWatchingItem; className?: string }) {
  return (
    <div className={`h-1 overflow-hidden rounded-full bg-white/25 ${className}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fraction(item) * 100)}>
      <div className="h-full rounded-full bg-ink" style={{ width: `${fraction(item) * 100}%` }} />
    </div>
  );
}

/** Home: a horizontal row of wide cards. */
export function ContinueRow({ items, playable, labels }: { items: ContinueWatchingItem[]; playable: Set<string>; labels: Labels }) {
  if (!items.length) return null;
  return (
    <section className="mt-14" aria-label={labels.continueWatching}>
      <h2 className="headline gutter mb-5 text-[22px] sm:text-[30px]">{labels.continueWatching}</h2>
      <div className="gutter no-scrollbar flex gap-3 overflow-x-auto pb-2 sm:gap-4 [&>*]:w-[72vw] sm:[&>*]:w-[300px] lg:[&>*]:w-[340px]">
        {items.map((item) => (
          <Link key={item.title.id} href={href(item, playable)} className="group block shrink-0">
            <div className="relative aspect-video overflow-hidden rounded-md bg-[var(--gold-soft)] shadow-[0_0_0_1px_var(--line)]">
              <Still item={item} />
              <Bar item={item} className="absolute inset-x-3 bottom-3" />
            </div>
            <div className="mt-2.5 flex items-baseline justify-between gap-3">
              <h3 className="truncate text-[15px] font-semibold">{item.title.name}</h3>
              <span className="shrink-0 text-[12.5px] text-ink-3">{timeLeft(item, labels.left)}</span>
            </div>
            {episodeLine(item) && <p className="truncate text-[13px] text-ink-3">{episodeLine(item)}</p>}
          </Link>
        ))}
      </div>
    </section>
  );
}

/** My List: one full-width row per item, with the progress spelled out. */
export function ContinueList({ items, playable, labels }: { items: ContinueWatchingItem[]; playable: Set<string>; labels: Labels }) {
  if (!items.length) return null;
  return (
    <section aria-label={labels.continueWatching} className="space-y-4">
      <h2 className="headline text-[22px] sm:text-[26px]">{labels.continueWatching}</h2>
      <ol className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {items.map((item) => (
          <li key={item.title.id}>
            <Link href={href(item, playable)} className="group flex items-center gap-4 py-4 sm:gap-6">
              <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-md bg-[var(--gold-soft)] sm:w-56">
                <Still item={item} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[16px] font-semibold sm:text-[19px]">{item.title.name}</h3>
                {episodeLine(item) && <p className="truncate text-[13px] text-ink-3 sm:text-sm">{episodeLine(item)}</p>}
                <div className="mt-3 flex items-center gap-3">
                  <Bar item={item} className="max-w-xs flex-1" />
                  <span className="shrink-0 text-[12.5px] text-ink-2 [font-variant-numeric:tabular-nums]">{timeLeft(item, labels.left)}</span>
                </div>
              </div>
              <span className="btn btn-sm btn-ghost hidden shrink-0 group-hover:bg-[var(--gold-soft)] md:inline-flex">{labels.resume} ▶</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
