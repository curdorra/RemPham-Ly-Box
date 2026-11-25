/**
 * TV mode: big-screen sizing and remote-control (arrow key) navigation.
 * On automatically for TV browsers; `?tv=1` / `?tv=0` forces it on or off
 * and is remembered in localStorage (handy for trying it on a laptop).
 */

export const TV_KEY = "rlb_tv";

/** Smart TV and streaming-stick browsers: Samsung Tizen, LG webOS, Fire TV, Android TV, Chromecast, Hisense VIDAA… */
export function isTvUserAgent(ua: string): boolean {
  return /SMART-TV|SmartTV|Tizen|Web0S|webOS.TV|NetCast|HbbTV|VIDAA|AFT[A-Z]|CrKey|BRAVIA|Android TV|GoogleTV|\bTV\b.*Android|Android.*\bTV\b/i.test(ua);
}

/** Remote "Back" buttons: Tizen 10009, webOS 461, and the standard key names. */
export function isBackKey(e: KeyboardEvent): boolean {
  return ["GoBack", "BrowserBack", "XF86Back"].includes(e.key) || e.keyCode === 10009 || e.keyCode === 461;
}

/**
 * Wide TV screens are scaled up (CSS zoom) so the desktop layout reads from
 * the sofa. Media queries still see the real width, so the zoom keeps at
 * least 1360px of layout room: every Tailwind breakpoint the page uses (up
 * to xl = 1280, and the header just fits at 1280) still has the space it
 * expects. 1920 → 1.41.
 */
export function tvZoom(viewportWidth: number): number {
  if (viewportWidth < 1600) return 1;
  return Math.min(1.5, Math.floor((viewportWidth / 1360) * 100) / 100);
}

type Dir = "up" | "down" | "left" | "right";
const DIRS: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
export const arrowDir = (key: string): Dir | undefined => DIRS[key];

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function visible(el: HTMLElement): boolean {
  if (el.closest("[aria-hidden='true'], [inert]")) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const style = getComputedStyle(el);
  return style.visibility !== "hidden" && style.opacity !== "0" && style.pointerEvents !== "none";
}

/** Inside something pinned to the screen (the header, the phone tab bar). */
function pinned(el: HTMLElement): boolean {
  for (let p: HTMLElement | null = el; p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).position === "fixed") return true;
  }
  return false;
}

/**
 * The best element to move to from `from` in `dir`: it must lie that way,
 * and nearer beats farther, with sideways distance counting double so
 * "down" stays in the column. Left/right only move within the same line
 * (a row's last poster doesn't jump to the header), and the pinned header
 * is only chosen when nothing in the page lies that way.
 */
export function nextFocus(from: Element | null, dir: Dir, root: ParentNode = document): HTMLElement | null {
  const all = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el !== from && visible(el));
  if (!from || from === document.body) {
    // Nothing focused yet: start at the top-left item on screen.
    const onScreen = all.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    });
    return onScreen.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0] ?? null;
  }
  const f = from.getBoundingClientRect();
  const fx = f.left + f.width / 2;
  const fy = f.top + f.height / 2;
  const horizontal = dir === "left" || dir === "right";
  const fromPinned = from instanceof HTMLElement && pinned(from);
  let best: { el: HTMLElement; score: number; pinned: boolean } | null = null;
  for (const el of all) {
    if (el.contains(from) || from.contains(el)) continue;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    // Edge-to-edge gap along the direction (so wide items next to narrow ones still line up).
    const along = dir === "right" ? r.left - f.right : dir === "left" ? f.left - r.right : dir === "down" ? r.top - f.bottom : f.top - r.bottom;
    const ahead = dir === "right" ? x > fx + 1 : dir === "left" ? x < fx - 1 : dir === "down" ? y > fy + 1 : y < fy - 1;
    if (!ahead || along < -Math.min(f.width, f.height) / 2) continue;
    // Same line only: the candidate must overlap the current item's height.
    if (horizontal && (r.bottom <= f.top + 4 || r.top >= f.bottom - 4)) continue;
    const isPinned = pinned(el);
    const across = horizontal ? Math.abs(y - fy) : Math.abs(x - fx);
    const score = Math.max(0, along) + across * 2;
    // From the page, anything in the page beats the pinned header; within the header, anything goes.
    const better = !best || (fromPinned ? score < best.score : best.pinned !== isPinned ? !isPinned : score < best.score);
    if (better) best = { el, score, pinned: isPinned };
  }
  return best?.el ?? null;
}
