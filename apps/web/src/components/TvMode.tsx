"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { arrowDir, isBackKey, isTvUserAgent, nextFocus, TV_KEY, tvZoom } from "@/lib/tv";

/** Turns TV mode on for TV browsers (or `?tv=1`): sizing via `html[data-tv]` + zoom, and arrow-key navigation. */
export function TvMode() {
  const [tv, setTv] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const forced = new URLSearchParams(location.search).get("tv");
    let stored: string | null = null;
    try {
      if (forced === "1" || forced === "0") localStorage.setItem(TV_KEY, forced);
      stored = localStorage.getItem(TV_KEY);
    } catch {}
    setTv(stored ? stored === "1" : isTvUserAgent(navigator.userAgent));
  }, []);

  // Sizing.
  useEffect(() => {
    const html = document.documentElement;
    if (!tv) {
      delete html.dataset.tv;
      html.style.removeProperty("zoom");
      return;
    }
    html.dataset.tv = "1";
    const fit = () => html.style.setProperty("zoom", String(tvZoom(window.innerWidth)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [tv]);

  // Remote control. The player has its own keys (arrows seek), so it's left alone there.
  useEffect(() => {
    if (!tv || pathname.startsWith("/watch")) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;
      const typing = active instanceof HTMLElement && active.matches("input:not([type=range]):not([type=checkbox]), textarea, select");
      if (isBackKey(e) || (e.key === "Backspace" && !typing)) {
        e.preventDefault();
        if (pathname !== "/") router.back();
        return;
      }
      const dir = arrowDir(e.key);
      // Inside a text field, left/right move the caret.
      if (!dir || (typing && (dir === "left" || dir === "right"))) return;
      const target = nextFocus(active, dir);
      if (!target) return;
      e.preventDefault();
      target.focus({ preventScroll: true });
      // Instant (overriding the page's scroll-behavior: smooth): TV browsers stutter on smooth
      // scrolling, and a held arrow key would queue up animations.
      target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tv, pathname, router]);

  return null;
}
