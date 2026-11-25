"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CinemaSchedule, SnackOrder, TitleSummary } from "@ott/shared";
import { api, ClientApiError } from "@/lib/api-client";
import { parseBmsPaste, type PastedShow } from "@/lib/bms-paste";
import { formatInr, formatShowtime } from "@/lib/format";

const NEXT: Partial<Record<SnackOrder["status"], SnackOrder["status"][]>> = {
  PLACED: ["ACCEPTED", "CANCELED"],
  ACCEPTED: ["OUT_FOR_DELIVERY", "CANCELED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
};

export function SnackQueue({ orders }: { orders: SnackOrder[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const move = async (id: string, status: string) => {
    try {
      await api(`/admin/snack-orders/${id}`, { method: "PATCH", body: { status } });
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "Update failed");
    }
  };
  return (
    <div className="space-y-3">
      {orders.length === 0 && <p className="text-ink-3">No open orders.</p>}
      {orders.map((o) => (
        <div key={o.id} className="panel flex flex-wrap items-start justify-between gap-4 p-4">
          <div>
            <div className="lbl text-gold">{o.status.replaceAll("_", " ")} · {o.when === "SCHEDULED" && o.scheduledFor ? formatShowtime(o.scheduledFor) : "ASAP"}</div>
            <p className="mt-1 text-[17px] font-semibold">{o.lines.map((l) => `${l.qty} × ${l.name}`).join(", ")}</p>
            <p className="text-sm text-ink-2">{o.address} · <a href={`tel:${o.phone}`} className="text-gold">{o.phone}</a> · {formatInr(o.totalPaise)}</p>
            {o.note && <p className="text-sm text-ink-3">“{o.note}”</p>}
          </div>
          <div className="flex gap-2">
            {(NEXT[o.status] ?? []).map((s) => (
              <button key={s} onClick={() => move(o.id, s)} className={`btn btn-sm ${s === "CANCELED" ? "btn-ghost" : "btn-red"}`}>
                {s.replaceAll("_", " ").toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      ))}
      {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
    </div>
  );
}

export function ShowtimeEditor({ schedule, titles }: { schedule: CinemaSchedule; titles: TitleSummary[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<"paste" | "manual">("paste");
  const [filmName, setFilmName] = useState("");
  const [titleId, setTitleId] = useState("");
  const [language, setLanguage] = useState("Mizo");
  const [date, setDate] = useState(schedule.days[1]?.date ?? "");
  const [times, setTimes] = useState("12:30, 15:30, 18:30");
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    setError(null);
    const list = times.split(/[,\s]+/).filter(Boolean);
    if (!list.every((x) => /^\d{1,2}:\d{2}$/.test(x))) return setError("Times look like 12:30, 18:00");
    try {
      await api("/admin/showtimes", {
        body: list.map((hm) => ({
          cinemaSlug: schedule.cinema.slug,
          filmName: filmName || titles.find((x) => x.id === titleId)?.name,
          ...(titleId && { titleId }),
          language,
          // Entered in cinema local time (IST).
          startsAt: `${date}T${hm.padStart(5, "0")}:00+05:30`,
        })),
      });
      setFilmName("");
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "Could not save");
    }
  };
  const remove = async (id: string) => {
    await api(`/admin/showtimes/${id}`, { method: "DELETE" });
    router.refresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <div className="panel grid grid-cols-1 content-start gap-3 p-5">
        <div className="flex flex-wrap gap-2">
          <button className={`btn btn-sm ${mode === "paste" ? "btn-red" : "btn-ghost"}`} onClick={() => setMode("paste")}>Paste from BookMyShow</button>
          <button className={`btn btn-sm ${mode === "manual" ? "btn-red" : "btn-ghost"}`} onClick={() => setMode("manual")}>Add by hand</button>
        </div>
        {mode === "paste" ? <ShowtimePaste schedule={schedule} titles={titles} /> : <>
        <select className="field" value={titleId} onChange={(e) => setTitleId(e.target.value)}>
          <option value="">— Film not on RemPham Ly Box —</option>
          {titles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <input className="field" placeholder="Film name (as on the poster)" value={filmName} onChange={(e) => setFilmName(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <input className="field" placeholder="Language" value={language} onChange={(e) => setLanguage(e.target.value)} />
        </div>
        <input className="field" placeholder="Times, e.g. 12:30, 18:00" value={times} onChange={(e) => setTimes(e.target.value)} />
        <button className="btn btn-red" disabled={!date || (!filmName && !titleId)} onClick={add}>Add showtimes</button>
        {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
        <p className="text-xs text-ink-3">Times are Aizawl time. Each day links to its BookMyShow page automatically.</p>
        </>}
      </div>
      <div className="space-y-4">
        {schedule.days.map((d) => (
          <div key={d.date}>
            <div className="lbl text-gold">{d.date}</div>
            <ul className="mt-2 flex flex-wrap gap-2">
              {d.showtimes.length === 0 && <li className="text-sm text-ink-3">—</li>}
              {d.showtimes.map((s) => (
                <li key={s.id} className="chip gap-2">
                  {s.filmName} · {new Date(s.startsAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" })}
                  <button onClick={() => remove(s.id)} aria-label="Remove" className="text-[#ff8a93]">✕</button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Staff copy a BookMyShow buy-tickets page (select all → copy) and paste it
 * here. BookMyShow has no public API, so this is how its schedule gets in.
 */
function ShowtimePaste({ schedule, titles }: { schedule: CinemaSchedule; titles: TitleSummary[] }) {
  const router = useRouter();
  const [date, setDate] = useState(schedule.days[1]?.date ?? "");
  const [pasted, setPasted] = useState("");
  const [shows, setShows] = useState<PastedShow[]>([]);
  const [replace, setReplace] = useState(true);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const day = schedule.days.find((d) => d.date === date);
  const existing = day?.showtimes ?? [];
  const titleFor = (name: string) => titles.find((t) => t.name.toLowerCase() === name.trim().toLowerCase());
  const edit = (i: number, filmName: string) => setShows((all) => all.map((s, j) => (j === i ? { ...s, filmName } : s)));

  const save = async () => {
    setError(null);
    setBusy(true);
    try {
      // Add the new ones first, so a failed save never leaves the day empty.
      await api("/admin/showtimes", {
        body: shows.map((s) => {
          const title = titleFor(s.filmName);
          return {
            cinemaSlug: schedule.cinema.slug,
            filmName: s.filmName.trim(),
            ...(title && { titleId: title.id }),
            ...(s.language && { language: s.language }),
            format: s.format,
            // Cinema local time (IST).
            startsAt: `${date}T${s.time}:00+05:30`,
          };
        }),
      });
      if (replace) await Promise.all(existing.map((s) => api(`/admin/showtimes/${s.id}`, { method: "DELETE" })));
      setSaved(`Saved ${shows.length} showtime${shows.length > 1 ? "s" : ""} for ${date}.`);
      setPasted("");
      setShows([]);
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-3">
        <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        {day && <a href={day.bookingUrl} target="_blank" rel="noreferrer" className="shrink-0 text-sm text-gold">Open on BookMyShow ↗</a>}
      </div>
      <textarea
        className="field h-auto min-h-32 py-2 text-sm"
        placeholder="On the BookMyShow page for this day: select all, copy, and paste here."
        value={pasted}
        onChange={(e) => {
          setPasted(e.target.value);
          setShows(parseBmsPaste(e.target.value));
          setSaved(null);
        }}
      />
      {saved && <p className="text-sm text-gold">{saved}</p>}
      {shows.length > 0 && (
        <ul className="grid gap-2.5">
          {shows.map((s, i) => (
            // Name gets the full width; language/format sit underneath so long titles aren't cut off.
            <li key={i} className="grid grid-cols-[3rem_1fr_auto] items-center gap-x-2 gap-y-0.5 text-sm">
              <span className="[font-variant-numeric:tabular-nums]">{s.time}</span>
              <input className="field h-8 min-w-0 text-sm" value={s.filmName} title={s.filmName} onChange={(e) => edit(i, e.target.value)} />
              <button onClick={() => setShows((all) => all.filter((_, j) => j !== i))} aria-label="Remove" className="text-[#ff8a93]">✕</button>
              <span className="col-start-2 text-xs text-ink-3">
                {[s.language, s.format].filter(Boolean).join(" · ")}
                {titleFor(s.filmName) && <span className="ml-2 text-gold">● On RemPham Ly Box</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {shows.length > 0 && existing.length > 0 && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
          Replace the {existing.length} showtime{existing.length > 1 ? "s" : ""} already on this day
        </label>
      )}
      <button className="btn btn-red" disabled={!date || busy || !shows.length || shows.some((s) => !s.filmName.trim())} onClick={save}>
        {shows.length ? `Save ${shows.length} showtime${shows.length > 1 ? "s" : ""}` : "Paste a schedule to preview"}
      </button>
      {error && <p className="text-sm text-[#ff8a93]">{error}</p>}
      <p className="text-xs text-ink-3">Check the preview before saving: fix any film name it read wrong, and remove anything that isn&apos;t a show.</p>
    </>
  );
}
