import type { TitleSummary } from "@ott/shared";
import { PosterCard } from "./Row";

export function TitleGrid({ titles, progress }: { titles: TitleSummary[]; progress?: Map<string, number> }) {
  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-4 sm:gap-y-8 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {titles.map((t) => (
        <PosterCard key={t.id} title={t} progress={progress?.get(t.id)} />
      ))}
    </div>
  );
}
