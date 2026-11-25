"use client";

import { type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { type Thumb, thumbAt } from "@/lib/thumbnails";
import { isBackKey } from "@/lib/tv";
import { useT } from "./LangProvider";

/** Controls fade out after this long without the mouse moving (while playing). */
const IDLE_MS = 3000;
const SKIP_SEC = 10;

export interface TrackOption {
  id: string;
  label: string;
}

interface Props {
  videoRef: RefObject<HTMLVideoElement | null>;
  /** The element that goes full screen (video + overlays). */
  frameRef: RefObject<HTMLDivElement | null>;
  heading: string;
  onBack: () => void;
  /** Opening night: everyone is in sync, so no seeking or skipping. */
  live: boolean;
  /** Hidden behind the "lights going down" curtain or an error. */
  hidden: boolean;
  subtitles: TrackOption[];
  subtitle: string;
  onSubtitle: (id: string) => void;
  audio: TrackOption[];
  audioTrack: string;
  onAudio: (id: string) => void;
  thumbnails: Thumb[] | null;
}

export function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec % 60);
  const m = Math.floor((sec / 60) % 60);
  const h = Math.floor(sec / 3600);
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

function useVideoState(videoRef: RefObject<HTMLVideoElement | null>) {
  const [s, setS] = useState({ paused: true, time: 0, duration: 0, buffered: 0, volume: 1, muted: false, waiting: false });
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const read = () => {
      let buffered = 0;
      for (let i = 0; i < v.buffered.length; i++) {
        if (v.buffered.start(i) <= v.currentTime + 0.5) buffered = Math.max(buffered, v.buffered.end(i));
      }
      setS((prev) => ({
        ...prev,
        paused: v.paused,
        time: v.currentTime,
        duration: Number.isFinite(v.duration) ? v.duration : 0,
        buffered,
        volume: v.volume,
        muted: v.muted,
      }));
    };
    const waiting = () => setS((p) => ({ ...p, waiting: true }));
    const flowing = () => setS((p) => ({ ...p, waiting: false }));
    const events = ["play", "pause", "timeupdate", "durationchange", "progress", "volumechange", "seeked", "loadedmetadata"];
    for (const e of events) v.addEventListener(e, read);
    v.addEventListener("waiting", waiting);
    for (const e of ["playing", "canplay", "pause"]) v.addEventListener(e, flowing);
    read();
    return () => {
      for (const e of events) v.removeEventListener(e, read);
      v.removeEventListener("waiting", waiting);
      for (const e of ["playing", "canplay", "pause"]) v.removeEventListener(e, flowing);
    };
  }, [videoRef]);
  return s;
}

export function PlayerControls(p: Props) {
  const t = useT();
  const v = useVideoState(p.videoRef);
  const [active, setActive] = useState(true);
  const [menu, setMenu] = useState<"subs" | "audio" | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [hover, setHover] = useState<{ frac: number; x: number } | null>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastSub = useRef(p.subtitles[0]?.id ?? "off");

  const poke = useCallback(() => {
    setActive(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setActive(false), IDLE_MS);
  }, []);
  useEffect(() => () => clearTimeout(idle.current), []);

  const video = () => p.videoRef.current;
  const togglePlay = useCallback(() => {
    const el = p.videoRef.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => undefined);
    else el.pause();
  }, [p.videoRef]);
  const skip = useCallback(
    (by: number) => {
      const el = p.videoRef.current;
      if (!el || p.live) return;
      el.currentTime = Math.max(0, Math.min((el.duration || 0) - 0.5, el.currentTime + by));
    },
    [p.videoRef, p.live],
  );
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => undefined);
    const frame = p.frameRef.current;
    if (frame?.requestFullscreen) return void frame.requestFullscreen().catch(() => undefined);
    // iPhone Safari only lets the <video> itself go full screen.
    (p.videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();
  }, [p.frameRef, p.videoRef]);
  const toggleMute = useCallback(() => {
    const el = p.videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    if (!el.muted && el.volume === 0) el.volume = 0.5;
  }, [p.videoRef]);

  useEffect(() => {
    const sync = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  // Remember the last language picked, so "c" can bring subtitles back.
  useEffect(() => {
    if (p.subtitle !== "off") lastSub.current = p.subtitle;
    else if (!p.subtitles.some((s) => s.id === lastSub.current)) lastSub.current = p.subtitles[0]?.id ?? "off";
  }, [p.subtitle, p.subtitles]);

  // Keyboard: space/k play, ←/→ 10s, ↑/↓ volume, m mute, f full screen, c subtitles.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (p.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      const el = p.videoRef.current;
      if (!el) return;
      const key = e.key.toLowerCase();
      let handled = true;
      // TV remotes: Back leaves the player, OK (Enter) plays/pauses unless a button has focus.
      if (isBackKey(e)) {
        if (menu) setMenu(null);
        else p.onBack();
      } else if (key === "enter" && !target?.closest("button, a, [role=slider]")) togglePlay();
      else if (key === " " || key === "k") {
        // A focused button would also "click" on space; play/pause only once.
        if (key === " " && target?.closest("button")) return;
        togglePlay();
      } else if (key === "arrowleft") skip(-SKIP_SEC);
      else if (key === "arrowright") skip(SKIP_SEC);
      else if (key === "arrowup") el.volume = Math.min(1, el.volume + 0.1);
      else if (key === "arrowdown") el.volume = Math.max(0, el.volume - 0.1);
      else if (key === "m") toggleMute();
      else if (key === "f") toggleFullscreen();
      else if (key === "c" && p.subtitles.length) p.onSubtitle(p.subtitle === "off" ? lastSub.current : "off");
      else if (key === "escape" && menu) setMenu(null);
      else handled = false;
      if (handled) {
        e.preventDefault();
        poke();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [p, menu, poke, skip, togglePlay, toggleFullscreen, toggleMute]);

  // Close an open menu when clicking anywhere else.
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (!(e.target instanceof Element && e.target.closest("[data-menu]"))) setMenu(null);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [menu]);

  const fracAt = (clientX: number) => {
    const r = barRef.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };
  const commitScrub = (frac: number) => {
    const el = video();
    if (el && v.duration) el.currentTime = frac * v.duration;
    setScrub(null);
  };

  const visible = !p.hidden && (active || v.paused || !!menu || scrub !== null);
  const shownFrac = scrub ?? (v.duration ? v.time / v.duration : 0);
  const previewFrac = scrub ?? hover?.frac ?? null;
  const previewSec = previewFrac !== null ? previewFrac * v.duration : null;
  const thumb = previewSec !== null && p.thumbnails ? thumbAt(p.thumbnails, previewSec) : null;
  const previewX = scrub !== null ? scrub * (barRef.current?.clientWidth ?? 0) : (hover?.x ?? 0);
  const iconBtn = "grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/10";

  return (
    <div
      className={`absolute inset-0 z-10 ${visible ? "" : "cursor-none"}`}
      onPointerMove={(e) => e.pointerType === "mouse" && poke()}
    >
      {/* Clicking the picture plays/pauses; on touch, a tap shows or hides the controls. */}
      <div
        className="absolute inset-0"
        onPointerUp={(e) => {
          if (p.hidden) return;
          if (e.pointerType === "mouse") {
            togglePlay();
            poke();
          } else if (visible && !v.paused) {
            clearTimeout(idle.current);
            setActive(false);
          } else poke();
        }}
        onDoubleClick={toggleFullscreen}
      />

      {v.waiting && !v.paused && !p.hidden && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="h-12 w-12 animate-spin rounded-full border-2 border-white/20 border-t-white" aria-label="Loading" />
        </div>
      )}
      {v.paused && !p.hidden && !v.waiting && (
        <button
          onClick={togglePlay}
          className="absolute top-1/2 left-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/45 backdrop-blur transition-transform hover:scale-105"
          aria-label={t("play")}
        >
          <Icon name="play" className="ml-1 h-9 w-9" />
        </button>
      )}

      {/* Top: back, title, live chip */}
      <div
        className={`absolute inset-x-0 top-0 flex items-center gap-4 bg-gradient-to-b from-[rgba(20,25,27,.8)] to-transparent p-4 pb-12 transition-opacity duration-300 sm:px-8 ${
          visible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <button onClick={p.onBack} className="icon-btn btn-ghost h-10 w-10 text-xl" aria-label={t("back")}>
          ‹
        </button>
        <p className="min-w-0 truncate font-serif text-[20px]">{p.heading}</p>
        {p.live && (
          <span className="chip chip-ox ml-auto shrink-0">
            <span className="live-dot" />
            {t("liveNow")}
          </span>
        )}
      </div>

      {/* Bottom: timeline + buttons */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(12,15,16,.92)] via-[rgba(12,15,16,.55)] to-transparent px-4 pt-20 pb-3 transition-opacity duration-300 sm:px-8 sm:pb-5 ${
          visible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div
          ref={barRef}
          role="slider"
          aria-label={p.live ? t("liveNoSeek") : t("seek")}
          aria-valuemin={0}
          aria-valuemax={Math.round(v.duration)}
          aria-valuenow={Math.round(v.time)}
          aria-valuetext={formatClock(v.time)}
          aria-disabled={p.live}
          className={`group relative flex h-6 items-center touch-none ${p.live ? "" : "cursor-pointer"}`}
          onPointerDown={(e) => {
            if (p.live || !v.duration) return;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            setScrub(fracAt(e.clientX));
          }}
          onPointerMove={(e) => {
            if (p.live || !v.duration) return;
            const frac = fracAt(e.clientX);
            if (scrub !== null) setScrub(frac);
            if (e.pointerType === "mouse") setHover({ frac, x: frac * e.currentTarget.clientWidth });
          }}
          onPointerUp={(e) => scrub !== null && commitScrub(fracAt(e.clientX))}
          onPointerCancel={() => setScrub(null)}
          onPointerLeave={() => setHover(null)}
        >
          <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/20 transition-[height] group-hover:h-1.5">
            <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: `${v.duration ? (v.buffered / v.duration) * 100 : 0}%` }} />
            <div className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${shownFrac * 100}%` }} />
          </div>
          {!p.live && (
            <span
              className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink shadow transition-transform ${
                scrub !== null ? "scale-125" : "scale-0 group-hover:scale-100"
              }`}
              style={{ left: `${shownFrac * 100}%` }}
            />
          )}
          {previewSec !== null && !p.live && (
            <div
              className="pointer-events-none absolute bottom-7 flex -translate-x-1/2 flex-col items-center gap-1.5"
              style={{ left: Math.min(Math.max(previewX, thumb ? 82 : 28), (barRef.current?.clientWidth ?? 0) - (thumb ? 82 : 28)) }}
            >
              {thumb && (
                <div
                  className="overflow-hidden rounded-md shadow-[0_0_0_1.5px_rgba(243,244,242,.85),0_8px_24px_rgba(0,0,0,.5)]"
                  style={{
                    width: thumb.w,
                    height: thumb.h,
                    backgroundImage: `url("${thumb.url}")`,
                    backgroundPosition: `-${thumb.x}px -${thumb.y}px`,
                  }}
                />
              )}
              <span className="rounded bg-black/70 px-1.5 py-0.5 text-xs font-semibold [font-variant-numeric:tabular-nums]">{formatClock(previewSec)}</span>
            </div>
          )}
        </div>

        <div className="mt-1 flex items-center gap-1 sm:gap-2">
          <button onClick={togglePlay} className={iconBtn} aria-label={v.paused ? t("play") : t("pause")}>
            <Icon name={v.paused ? "play" : "pause"} className="h-6 w-6" />
          </button>
          {!p.live && (
            <>
              {/* Narrow phones drop these (the timeline is easy to drag there) so CC + audio + full screen still fit. */}
              <button onClick={() => skip(-SKIP_SEC)} className={`${iconBtn} max-[419px]:hidden`} aria-label={t("back10")}>
                <Icon name="back10" className="h-6 w-6" />
              </button>
              <button onClick={() => skip(SKIP_SEC)} className={`${iconBtn} max-[419px]:hidden`} aria-label={t("forward10")}>
                <Icon name="forward10" className="h-6 w-6" />
              </button>
            </>
          )}
          <div className="group/vol flex items-center">
            <button onClick={toggleMute} className={iconBtn} aria-label={v.muted || v.volume === 0 ? t("unmute") : t("mute")}>
              <Icon name={v.muted || v.volume === 0 ? "muted" : "volume"} className="h-6 w-6" />
            </button>
            {/* Phones set volume with their buttons; the slider is for mouse users. */}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={v.muted ? 0 : v.volume}
              aria-label={t("volume")}
              onChange={(e) => {
                const el = video();
                if (!el) return;
                el.volume = Number(e.target.value);
                el.muted = el.volume === 0;
              }}
              className="hidden w-0 accent-[var(--color-ink)] opacity-0 transition-all duration-200 group-hover/vol:w-24 group-hover/vol:opacity-100 focus-visible:w-24 focus-visible:opacity-100 sm:block"
            />
          </div>
          <span className="ml-1 text-sm whitespace-nowrap text-ink-2 [font-variant-numeric:tabular-nums]">
            {p.live ? (
              <span className="inline-flex items-center gap-2 font-semibold tracking-[.14em] text-ink uppercase">
                <span className="live-dot" />
                Live
              </span>
            ) : (
              <>
                <span className="text-ink">{formatClock(scrub !== null ? scrub * v.duration : v.time)}</span>
                <span className="hidden sm:inline"> / {formatClock(v.duration)}</span>
              </>
            )}
          </span>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {p.subtitles.length > 0 && (
              <Menu
                open={menu === "subs"}
                onToggle={() => setMenu(menu === "subs" ? null : "subs")}
                label={t("subtitles")}
                icon={<Icon name={p.subtitle === "off" ? "cc" : "ccOn"} className="h-6 w-6" />}
                options={[{ id: "off", label: t("subsOff") }, ...p.subtitles]}
                value={p.subtitle}
                onPick={(id) => {
                  p.onSubtitle(id);
                  setMenu(null);
                }}
              />
            )}
            {p.audio.length > 1 && (
              <Menu
                open={menu === "audio"}
                onToggle={() => setMenu(menu === "audio" ? null : "audio")}
                label={t("audio")}
                icon={<Icon name="audio" className="h-6 w-6" />}
                options={p.audio}
                value={p.audioTrack}
                onPick={(id) => {
                  p.onAudio(id);
                  setMenu(null);
                }}
              />
            )}
            <button onClick={toggleFullscreen} className={iconBtn} aria-label={fullscreen ? t("exitFullscreen") : t("fullscreen")}>
              <Icon name={fullscreen ? "shrink" : "expand"} className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Menu(props: {
  open: boolean;
  onToggle: () => void;
  label: string;
  icon: ReactNode;
  options: TrackOption[];
  value: string;
  onPick: (id: string) => void;
}) {
  return (
    <div className="relative" data-menu>
      <button
        onClick={props.onToggle}
        className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-white/10"
        aria-label={props.label}
        aria-haspopup="menu"
        aria-expanded={props.open}
      >
        {props.icon}
      </button>
      {props.open && (
        <div role="menu" aria-label={props.label} className="panel absolute right-0 bottom-14 w-56 bg-[rgba(24,29,31,.94)] p-2 shadow-2xl backdrop-blur-xl">
          <div className="lbl px-3 pt-1 pb-2 text-ink-3">{props.label}</div>
          {props.options.map((o) => (
            <button
              key={o.id}
              role="menuitemradio"
              aria-checked={o.id === props.value}
              onClick={() => props.onPick(o.id)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] hover:bg-white/10"
            >
              <span className="w-4 text-gold">{o.id === props.value ? "✓" : ""}</span>
              <span className="truncate">{o.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const PATHS: Record<string, ReactNode> = {
  play: <path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
      <rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  back10: (
    <>
      <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6" />
      <path d="M4 3.5v5.1h5.1" />
      <text x="12.2" y="15.6" fontSize="7.5" fontWeight="700" textAnchor="middle" fill="currentColor" stroke="none">10</text>
    </>
  ),
  forward10: (
    <>
      <path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.6" />
      <path d="M20 3.5v5.1h-5.1" />
      <text x="11.8" y="15.6" fontSize="7.5" fontWeight="700" textAnchor="middle" fill="currentColor" stroke="none">10</text>
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  muted: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  cc: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M10.5 10.3a2.3 2.3 0 1 0 0 3.4M17 10.3a2.3 2.3 0 1 0 0 3.4" />
    </>
  ),
  ccOn: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="currentColor" />
      <path d="M10.5 10.3a2.3 2.3 0 1 0 0 3.4M17 10.3a2.3 2.3 0 1 0 0 3.4" stroke="#14191b" />
    </>
  ),
  audio: (
    <>
      <path d="M4 14v-3a8 8 0 0 1 16 0v3" />
      <rect x="3" y="13" width="4.5" height="7" rx="1.5" fill="currentColor" />
      <rect x="16.5" y="13" width="4.5" height="7" rx="1.5" fill="currentColor" />
    </>
  ),
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  shrink: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
};

function Icon({ name, className }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
