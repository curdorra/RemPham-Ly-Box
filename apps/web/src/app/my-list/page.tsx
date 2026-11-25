import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ContinueList } from "@/components/Continue";
import { TitleGrid } from "@/components/TitleGrid";
import { getContinueWatching, getMe, getMyList, getTickets } from "@/lib/api-server";
import { getT } from "@/lib/lang-server";

export const metadata: Metadata = { title: "My List" };

export default async function MyListPage() {
  if (!(await getMe())) redirect("/login?next=/my-list");
  const [titles, continuing, tickets, t] = await Promise.all([
    getMyList(),
    getContinueWatching().catch(() => []),
    getTickets().catch(() => []),
    getT(),
  ]);
  const playable = new Set(tickets.filter((x) => ["READY", "ACTIVE", "LIVE"].includes(x.state)).map((x) => x.title.id));
  const progress = new Map(continuing.filter((c) => c.durationSec > 0).map((c) => [c.title.id, c.positionSec / c.durationSec]));
  return (
    <div className="gutter space-y-12 pt-28 sm:pt-32">
      <div className="flex items-baseline gap-5">
        <h1 className="display text-[clamp(36px,4.6vw,56px)]">{t("myList")}</h1>
        <span className="text-[13px] tracking-[.04em] text-ink-2">
          {titles.length} {t("saved").toLowerCase()}
        </span>
      </div>
      <ContinueList items={continuing} playable={playable} labels={{ continueWatching: t("continueWatching"), left: t("left"), resume: t("resume") }} />
      <section className="space-y-5">
        {continuing.length > 0 && <h2 className="headline text-[22px] sm:text-[26px]">{t("saved")}</h2>}
        {titles.length ? <TitleGrid titles={titles} progress={progress} /> : <p className="font-serif text-[24px] sm:text-[28px]">Nothing saved here yet.</p>}
      </section>
    </div>
  );
}
