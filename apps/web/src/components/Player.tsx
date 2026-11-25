"use client";

import Hls from "hls.js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PlaybackInfo } from "@ott/shared";
import { api, ClientApiError } from "@/lib/api-client";
import { getDeviceId } from "@/lib/device";
import { type Thumb, loadThumbnails } from "@/lib/thumbnails";
import { useT } from "./LangProvider";
import { PlayerControls, type TrackOption } from "./PlayerControls";

const PROGRESS_INTERVAL_MS = 10_000;
/** Keeps this device's screen claimed; the API frees screens silent for ~90s. */
const HEARTBEAT_INTERVAL_MS = 30_000;
/** During a live opening night, drift beyond this is snapped back. */
const LIVE_DRIFT_SEC = 5;
/** How long the "lights are going down" card stays before the film fades in. */
const LIGHTS_MS = 2600;
/** The viewer's subtitle language ("off" or a code like "en"), kept across films. */
const SUBS_KEY = "rlb_subs";
/** The viewer's audio language, kept across films that have more than one. */
const AUDIO_KEY = "rlb_audio";

type SubTrack = { lang: string; label: string };
type AudioTrackOption = TrackOption & { lang: string };
/** Safari's native HLS exposes audio renditions here (not in TypeScript's DOM types). */
type NativeAudioTracks = ArrayLike<{ id: string; label: string; language: string; enabled: boolean }> & EventTarget;
const isSubTrack = (t: TextTrack) => t.kind === "subtitles" || t.kind === "captions";

/** A track's name, or its language ("lus" → "Mizo") when the name is generic like ffmpeg's "audio_1". */
function trackLabel(name: string | undefined, lang: string | undefined, i: number): string {
  if (name && !/^(audio|track|stream)[ _-]?\d*$/i.test(name)) return name;
  if (lang) {
    try {
      return new Intl.DisplayNames(["en"], { type: "language" }).of(lang) ?? lang;
    } catch {
      return lang;
    }
  }
  return name || `Track ${i + 1}`;
}

const savedAudio = () => {
  try {
    return localStorage.getItem(AUDIO_KEY);
  } catch {
    return null;
  }
};

type State =
  | { kind: "loading" }
  | { kind: "ready"; info: PlaybackInfo }
  | { kind: "error"; code: string; message: string; details?: { startsAt?: string } };

export function Player({ titleId, episodeId }: { titleId: string; episodeId?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  // Last known playhead; read on unmount, when the <video> may already be torn down.
  const positionRef = useRef<{ positionSec: number; durationSec: number } | null>(null);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [ended, setEnded] = useState(false);
  const [lights, setLights] = useState(true);
  const [now, setNow] = useState(0);
  const [subTracks, setSubTracks] = useState<SubTrack[]>([]);
  const [subLang, setSubLang] = useState("off");
  const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([]);
  const [audioTrack, setAudioTrack] = useState("");
  const [thumbnails, setThumbnails] = useState<Thumb[] | null>(null);
  const router = useRouter();
  const t = useT();

  const lightsRef = useRef(true);
  useEffect(() => {
    const id = setTimeout(() => {
      lightsRef.current = false;
      setLights(false);
      const v = videoRef.current;
      if (v && v.readyState > 0 && v.paused) void v.play().catch(() => undefined);
    }, LIGHTS_MS);
    return () => clearTimeout(id);
  }, []);
  const deviceId = useRef<string>("");
  // When the live grant was received, to compute where the live playhead is now.
  const grantedAt = useRef(0);

  // 1. Request a playback grant (entitlement check happens server-side).
  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    setEnded(false);
    positionRef.current = null;
    deviceId.current ||= getDeviceId();
    api<PlaybackInfo>("/playback", { body: { titleId, episodeId, deviceId: deviceId.current } })
      .then((info) => {
        if (cancelled) return;
        grantedAt.current = performance.now();
        setState({ kind: "ready", info });
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ClientApiError && e.status === 401) {
          router.replace(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
          return;
        }
        setState({
          kind: "error",
          code: e instanceof ClientApiError ? e.code : "error",
          message: e instanceof Error ? e.message : "Playback failed",
          details: e instanceof ClientApiError ? (e.details as { startsAt?: string } | undefined) : undefined,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [titleId, episodeId, router]);

  const info = state.kind === "ready" ? state.info : null;

  // 2. Attach the HLS stream (native HLS on Safari, hls.js elsewhere).
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !info) return;

    const start = () => {
      // Live screenings: join where the hall is now (the lights card took a moment).
      const at = info.live ? info.live.offsetSec + (performance.now() - grantedAt.current) / 1000 : info.resumeFromSec;
      if (at > 0) video.currentTime = at;
      if (!lightsRef.current) void video.play().catch(() => undefined);
    };

    if (Hls.isSupported()) {
      const hls = new Hls({ capLevelToPlayerSize: true });
      hlsRef.current = hls;
      hls.loadSource(info.manifestUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, start);
      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_e, data) => {
        const tracks = data.audioTracks.map((a, i) => ({ id: String(i), lang: a.lang ?? "", label: trackLabel(a.name, a.lang, i) }));
        setAudioTracks(tracks);
        const saved = savedAudio();
        const match = saved ? tracks.find((a) => a.lang === saved) : undefined;
        if (match && Number(match.id) !== hls.audioTrack) hls.audioTrack = Number(match.id);
        setAudioTrack(String(hls.audioTrack));
      });
      hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, (_e, data) => setAudioTrack(String(data.id)));
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (!data.fatal) return;
        // The film key is only handed out while this screen is in use (see /playback/key).
        if (data.details === Hls.ErrorDetails.KEY_LOAD_ERROR) {
          setState({ kind: "error", code: "stream_error", message: "Your viewing session ended. Reopen the film to keep watching." });
        } else {
          setState({ kind: "error", code: "stream_error", message: "The stream could not be played." });
        }
      });
      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    }
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = info.manifestUrl;
      video.addEventListener("loadedmetadata", start, { once: true });
      const list = (video as HTMLVideoElement & { audioTracks?: NativeAudioTracks }).audioTracks;
      const syncAudio = () => {
        if (!list) return;
        const tracks = Array.from(list);
        setAudioTracks(tracks.map((a, i) => ({ id: String(i), lang: a.language, label: trackLabel(a.label, a.language, i) })));
        setAudioTrack(String(Math.max(0, tracks.findIndex((a) => a.enabled))));
      };
      list?.addEventListener("addtrack", syncAudio);
      list?.addEventListener("change", syncAudio);
      return () => {
        list?.removeEventListener("addtrack", syncAudio);
        list?.removeEventListener("change", syncAudio);
        video.removeAttribute("src");
        video.load();
      };
    }
    setState({ kind: "error", code: "unsupported", message: "This browser cannot play HLS video." });
  }, [info]);

  // Subtitle languages arrive as text tracks from the playlist (hls.js and native HLS alike).
  useEffect(() => {
    const list = videoRef.current?.textTracks;
    if (!list || !info) return;
    try {
      setSubLang(localStorage.getItem(SUBS_KEY) ?? "off");
    } catch {}
    // One entry per language: some streams carry both "subtitles" and "captions" in the same one.
    const sync = () => setSubTracks([...new Map([...list].filter(isSubTrack).map((t) => [t.language, { lang: t.language, label: t.label || t.language }] as const)).values()]);
    sync();
    list.addEventListener("addtrack", sync);
    list.addEventListener("removetrack", sync);
    return () => {
      list.removeEventListener("addtrack", sync);
      list.removeEventListener("removetrack", sync);
    };
  }, [info]);

  // Showing a track is all it takes: hls.js notices and loads that language.
  useEffect(() => {
    const list = videoRef.current?.textTracks;
    if (!list) return;
    // Show only the first track in the chosen language, so lines aren't drawn twice.
    let shown = false;
    for (const t of list) {
      if (!isSubTrack(t)) continue;
      const show: boolean = !shown && t.language === subLang;
      t.mode = show ? "showing" : "disabled";
      shown ||= show;
    }
  }, [subLang, subTracks]);

  const pickSubs = (lang: string) => {
    setSubLang(lang);
    try {
      localStorage.setItem(SUBS_KEY, lang);
    } catch {}
  };

  const pickAudio = (id: string) => {
    const i = Number(id);
    const hls = hlsRef.current;
    if (hls) hls.audioTrack = i;
    else {
      const list = (videoRef.current as (HTMLVideoElement & { audioTracks?: NativeAudioTracks }) | null)?.audioTracks;
      if (list) for (let j = 0; j < list.length; j++) list[j].enabled = j === i;
    }
    setAudioTrack(id);
    const lang = audioTracks.find((a) => a.id === id)?.lang;
    try {
      if (lang) localStorage.setItem(AUDIO_KEY, lang);
    } catch {}
  };

  // Scrubber previews, when the film was packaged with them.
  useEffect(() => {
    setThumbnails(null);
    if (!info || info.live) return;
    let cancelled = false;
    void loadThumbnails(info.manifestUrl).then((t) => !cancelled && setThumbnails(t));
    return () => {
      cancelled = true;
    };
  }, [info]);

  // Where everyone else in the hall is right now.
  const livePosition = useCallback(
    () => (info?.live ? info.live.offsetSec + (performance.now() - grantedAt.current) / 1000 : 0),
    [info],
  );

  // Keep the screen claimed while playing; give it back on close.
  useEffect(() => {
    if (!info) return;
    const body = { ticketId: info.ticket.id, deviceId: deviceId.current };
    const timer = setInterval(() => {
      api("/playback/heartbeat", { body }).catch((e) => {
        if (e instanceof ClientApiError && (e.code === "too_many_screens" || e.code === "ticket_required")) {
          videoRef.current?.pause();
          setState({ kind: "error", code: e.code, message: e.message });
        }
      });
    }, HEARTBEAT_INTERVAL_MS);
    const release = () =>
      void fetch("/api/playback/release", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        keepalive: true,
      });
    window.addEventListener("pagehide", release);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", release);
      release();
    };
  }, [info]);

  // 3. Report progress periodically, on pause, and when leaving the page.
  const reportProgress = useCallback(
    (useBeacon = false) => {
      const pos = positionRef.current;
      if (!info || !pos) return;
      const body = { titleId: info.title.id, episodeId: info.episode?.id ?? null, ...pos };
      if (useBeacon) {
        // keepalive lets the PUT complete while the page unloads.
        void fetch("/api/me/progress", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
          keepalive: true,
        });
      } else {
        void api("/me/progress", { method: "PUT", body }).catch(() => undefined);
      }
    },
    [info],
  );

  useEffect(() => {
    if (!info) return;
    const video = videoRef.current;
    const timer = setInterval(() => {
      if (video && !video.paused) reportProgress();
    }, PROGRESS_INTERVAL_MS);
    const onHide = () => reportProgress(true);
    window.addEventListener("pagehide", onHide);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", onHide);
      reportProgress(true);
    };
  }, [info, reportProgress]);

  const heading = info
    ? info.episode
      ? `${info.title.name} · S${info.episode.seasonNumber}:E${info.episode.number} ${info.episode.name}`
      : info.title.name
    : "";

  return (
    <div ref={frameRef} className="fixed inset-0 z-50 flex items-center justify-center bg-black">
      {info && (
        <video
          ref={videoRef}
          playsInline
          className="h-full w-full"
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            setNow(v.currentTime);
            if (Number.isFinite(v.duration) && v.duration >= 1) {
              positionRef.current = { positionSec: Math.floor(v.currentTime), durationSec: Math.floor(v.duration) };
            }
          }}
          onPause={() => reportProgress()}
          onSeeking={(e) => {
            // Opening nights play in sync: no skipping ahead or back.
            if (!info.live) return;
            const target = livePosition();
            if (Math.abs(e.currentTarget.currentTime - target) > LIVE_DRIFT_SEC) e.currentTarget.currentTime = target;
          }}
          onEnded={() => {
            reportProgress();
            setEnded(true);
          }}
        />
      )}

      {info && (
        <PlayerControls
          videoRef={videoRef}
          frameRef={frameRef}
          heading={heading}
          onBack={() => router.back()}
          live={!!info.live}
          hidden={lights || state.kind !== "ready"}
          subtitles={subTracks.map((s) => ({ id: s.lang, label: s.label }))}
          subtitle={subLang}
          onSubtitle={pickSubs}
          audio={audioTracks}
          audioTrack={audioTrack}
          onAudio={pickAudio}
          thumbnails={thumbnails}
        />
      )}

      {/* Skip intro / next episode */}
      {info && !info.live && info.markers.introEndSec !== null && now >= (info.markers.introStartSec ?? 0) && now < info.markers.introEndSec && (
        <button
          onClick={() => {
            if (videoRef.current && info.markers.introEndSec !== null) videoRef.current.currentTime = info.markers.introEndSec;
          }}
          className="btn btn-ghost absolute right-4 bottom-36 z-10 sm:right-8"
        >
          {t("skipIntro")} ⏭
        </button>
      )}
      {info?.nextEpisodeId && info.markers.creditsStartSec !== null && now >= info.markers.creditsStartSec && !ended && (
        <Link href={`/watch/${titleId}?episode=${info.nextEpisodeId}`} replace className="btn btn-ivory absolute right-4 bottom-36 z-10 sm:right-8">
          {t("nextEpisode")} ▶
        </Link>
      )}

      {/* The lights go down */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black text-center ${
          // An error replaces the curtain at once, so its message is never drawn over "The lights are going down…".
          state.kind === "error"
            ? "hidden"
            : `transition-opacity duration-[1200ms] ${lights || state.kind === "loading" ? "opacity-100" : "opacity-0"}`
        }`}
        aria-hidden="true"
      >
        <div>
          <div className="lbl text-gold">{t("enjoy")}</div>
          <p className="display mt-3 text-[clamp(32px,5vw,60px)] text-ink-2">{t("lightsDown")}</p>
          <div className="mx-auto mt-5 h-0.5 w-40 overflow-hidden bg-white/10">
            <i className="block h-full w-0 bg-gold" style={{ animation: `fill ${LIGHTS_MS}ms linear forwards` }} />
          </div>
        </div>
      </div>

      {state.kind === "error" && (
        <div className="relative z-30 max-w-md space-y-4 p-6 text-center">
          <p className="headline text-[26px]">{state.message}</p>
          {state.code === "premiere_not_started" && state.details?.startsAt && (
            <p className="text-ink-2">Doors open at {new Date(state.details.startsAt).toLocaleString()}.</p>
          )}
          {state.code === "ticket_required" && (
            <button onClick={() => router.back()} className="btn btn-red">
              {t("book")}
            </button>
          )}
        </div>
      )}

      {ended && info?.nextEpisodeId && (
        <Link
          href={`/watch/${titleId}?episode=${info.nextEpisodeId}`}
          replace
          className="btn btn-ivory absolute right-4 bottom-36 z-10 sm:right-8"
        >
          {t("nextEpisode")} ▶
        </Link>
      )}
    </div>
  );
}
