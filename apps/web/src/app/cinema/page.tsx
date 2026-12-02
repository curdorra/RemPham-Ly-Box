import type { Metadata } from "next";
import Image from "next/image";
import { CinemaDays } from "@/components/CinemaDays";
import { SectionHead } from "@/components/SectionHead";
import hall from "@/assets/cinema-hall.jpg";
import { getCinema } from "@/lib/api-server";
import { getT } from "@/lib/lang-server";

export const metadata: Metadata = { title: "At the cinema" };

export default async function CinemaPage() {
  const [schedule, t] = await Promise.all([getCinema(7), getT()]);
  return (
    <div>
      {/* The hall itself: recliners under the red ceiling, fading into the page. */}
      <div className="relative h-[clamp(240px,46vw,560px)] overflow-hidden">
        <Image src={hall} alt={`Inside ${schedule.cinema.name}: rows of leather recliners and a lit aisle`} fill priority placeholder="blur" sizes="100vw" className="object-cover object-[50%_60%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[rgba(47,55,58,.35)] via-transparent to-[var(--color-bg)]" />
      </div>
      <div className="gutter -mt-16 relative">
        <SectionHead label={`${schedule.cinema.name} · ${schedule.cinema.city}`} title={t("cinemaTitle")} sub={t("cinemaSub")} />
        <CinemaDays schedule={schedule} />
      </div>
    </div>
  );
}
