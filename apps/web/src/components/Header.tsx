"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Me, Suggestion } from "@ott/shared";
import { api } from "@/lib/api-client";
import { useT } from "./LangProvider";
import { Logo } from "./Logo";
import { Avatar } from "./Avatar";
import { FEATURES } from "@/lib/site";

const NAV = (
  [
    ["/", "navHome", true],
    ["/opening", "navOpening", FEATURES.openingNights],
    ["cinema", "navCinema", true],
    ["/snacks", "navSnacks", FEATURES.snacks],
    ["/box-office", "navBoxOffice", FEATURES.boxOffice],
  ] as const
)
  .filter(([, , on]) => on)
  .map(([href, key]) => [href, key] as const);

/** "At the Cinema" goes straight to today's RemPhamLy Cinema page on BookMyShow. */
function bmsUrl() {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()).replaceAll("-", "");
  return `https://in.bookmyshow.com/cinemas/AIZW/remphamly-cinema-aizawl/buytickets/RHCA/${day}`;
}

function SearchBox({ onDone }: { onDone?: () => void }) {
  const t = useT();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!q.trim()) {
      setItems([]);
      return;
    }
    const id = setTimeout(() => {
      api<Suggestion[]>(`/search/suggest?q=${encodeURIComponent(q)}`).then(setItems).catch(() => setItems([]));
    }, 150);
    return () => clearTimeout(id);
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    onDone?.();
    router.push(href);
  };

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={t("searchPlaceholder")}
        aria-label={t("search")}
        className="h-10 w-full rounded-full bg-[var(--gold-soft)] pl-10 pr-4 text-sm outline-none placeholder:text-ink-3 focus:bg-[rgba(243,244,242,.16)] xl:w-44"
      />
      <svg className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="6.5" />
        <path d="M20 20l-4-4" />
      </svg>
      {open && items.length > 0 && (
        <ul className="panel absolute top-12 right-0 left-0 z-50 overflow-hidden bg-[rgba(31,38,41,.92)] p-1 shadow-2xl xl:w-80">
          {items.map((s) => (
            <li key={`${s.kind}:${s.text}`}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(s.kind === "title" && s.slug ? `/title/${s.slug}` : `/search?q=${encodeURIComponent(s.text)}`)}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-[var(--gold-soft)]"
              >
                <span className={s.kind === "title" ? "font-semibold" : ""}>{s.text}</span>
                <span className="lbl text-[10px] text-ink-3">{s.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

export function Header({ me, ticketCount }: { me: Me | null; ticketCount: number }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  const switchProfile = async (profileId: string) => {
    await api("/profiles/current", { method: "PUT", body: { profileId } });
    setMenu(false);
    router.refresh();
  };
  const signOut = async () => {
    await api("/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };
  if (pathname.startsWith("/watch")) return null;

  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background,box-shadow] duration-300 ${
        solid ? "bg-[rgba(40,47,51,.86)] shadow-[0_1px_0_var(--line)] backdrop-blur-xl" : "bg-gradient-to-b from-[rgba(40,48,52,.7)] to-transparent"
      }`}
    >
      <div className="gutter flex h-[72px] items-center gap-4 xl:gap-6">
        <Logo />
        <nav className="hidden flex-1 justify-center gap-1 lg:flex">
          {NAV.map(([href, key]) => {
            const cls = `whitespace-nowrap border-b-[1.5px] px-2.5 py-1 xl:px-3 text-[12px] font-semibold tracking-[.16em] uppercase transition-colors hover:text-ink ${
              (href === "/" ? pathname === "/" : pathname.startsWith(href)) ? "border-ink text-ink" : "border-transparent text-ink-2"
            }`;
            return href === "cinema" ? (
              <a key={href} href={bmsUrl()} target="_blank" rel="noopener" className={cls}>{t(key)}</a>
            ) : (
              <Link key={href} href={href} className={cls}>{t(key)}</Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <div className="hidden xl:block">
            <SearchBox />
          </div>
          <button className="icon-btn hidden h-10 w-10 lg:inline-grid xl:hidden" aria-label={t("search")} onClick={() => setMobileSearch((v) => !v)}>
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M20 20l-4-4" />
            </svg>
          </button>
          {me ? (
            <>
              <Link href="/account" className="relative hidden h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[11.5px] font-semibold tracking-[.16em] uppercase shadow-[inset_0_0_0_1.5px_var(--line-2)] xl:inline-flex">
                {t("myTickets")}
                {ticketCount > 0 && <b className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[11px] text-[#20272a]">{ticketCount}</b>}
              </Link>
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenu((m) => !m)} aria-label="Profiles" aria-expanded={menu}>
                  <Avatar profile={me.profile} size={34} />
                </button>
                {menu && (
                  <div className="panel absolute top-12 right-0 z-50 w-60 bg-[rgba(31,38,41,.92)] p-2 shadow-2xl">
                    {me.profiles.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => switchProfile(p.id)}
                        className="flex w-full items-center gap-3 px-2 py-2 text-left hover:bg-[var(--gold-soft)]"
                      >
                        <Avatar profile={p} size={30} />
                        <span className="flex-1 truncate">{p.name}</span>
                        {p.id === me.profile.id && <span className="text-gold">✓</span>}
                      </button>
                    ))}
                    <div className="my-1 h-px bg-[var(--line)]" />
                    <Link href="/profiles" onClick={() => setMenu(false)} className="block px-2 py-2 text-sm hover:bg-[var(--gold-soft)]">{t("manageProfiles")}</Link>
                    <Link href="/account" onClick={() => setMenu(false)} className="block px-2 py-2 text-sm hover:bg-[var(--gold-soft)]">{t("myTickets")}</Link>
                    <Link href="/my-list" onClick={() => setMenu(false)} className="block px-2 py-2 text-sm hover:bg-[var(--gold-soft)]">{t("myList")}</Link>
                    {/* On phones these aren't in the tab bar. */}
                    {FEATURES.boxOffice && <Link href="/box-office" onClick={() => setMenu(false)} className="block px-2 py-2 text-sm hover:bg-[var(--gold-soft)] lg:hidden">{t("navBoxOffice")}</Link>}
                    <a href={bmsUrl()} target="_blank" rel="noopener" onClick={() => setMenu(false)} className="block px-2 py-2 text-sm hover:bg-[var(--gold-soft)] lg:hidden">{t("navCinema")} ↗</a>
                    {me.role === "ADMIN" && <Link href="/admin" onClick={() => setMenu(false)} className="block px-2 py-2 text-sm hover:bg-[var(--gold-soft)]">Staff</Link>}
                    <div className="my-1 h-px bg-[var(--line)]" />
                    <button onClick={signOut} className="block w-full px-2 py-2 text-left text-sm text-ink-2 hover:bg-[var(--gold-soft)]">{t("signOut")}</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link href="/login" className="btn btn-red btn-sm">{t("signIn")}</Link>
          )}
        </div>
      </div>
      {mobileSearch && (
        <div className="gutter pb-3 xl:hidden">
          <SearchBox onDone={() => setMobileSearch(false)} />
        </div>
      )}
    </header>
    <TabBar pathname={pathname} signedIn={!!me} ticketCount={ticketCount} />
    </>
  );
}

/** Phones and tablets: the main sections in thumb reach. Box Office and At the Cinema are in the profile menu. */
function TabBar({ pathname, signedIn, ticketCount }: { pathname: string; signedIn: boolean; ticketCount: number }) {
  const t = useT();
  const tabs: { href: string; label: string; icon: TabIconName }[] = [
    { href: "/", label: t("navHome"), icon: "home" as const },
    FEATURES.openingNights && { href: "/opening", label: t("tabOpening"), icon: "star" as const },
    { href: "/search", label: t("search"), icon: "search" as const },
    FEATURES.snacks && { href: "/snacks", label: t("navSnacks"), icon: "snacks" as const },
    signedIn ? { href: "/account", label: t("tickets"), icon: "ticket" as const } : { href: "/login", label: t("signIn"), icon: "user" as const },
  ].filter((x) => !!x);
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[rgba(35,42,45,.94)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[10.5px] font-semibold tracking-[.06em] ${active ? "text-ink" : "text-ink-3"}`}
              >
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-ink" />}
                <span className="relative">
                  <TabIcon name={tab.icon} />
                  {tab.icon === "ticket" && ticketCount > 0 && (
                    <b className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[10px] leading-none text-[#20272a]">{ticketCount}</b>
                  )}
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

type TabIconName = "home" | "star" | "search" | "snacks" | "ticket" | "user";

function TabIcon({ name }: { name: TabIconName }) {
  const paths = {
    home: <path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" />,
    star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" />,
    search: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M20 20l-4-4" />
      </>
    ),
    snacks: (
      <>
        <path d="M6 9h12l-1.5 11h-9z" />
        <path d="M7.5 9a2.2 2.2 0 0 1 1.6-3.6A2.6 2.6 0 0 1 14 5a2.3 2.3 0 0 1 3 2.6A2 2 0 0 1 17 9M10 9l.6 11M14 9l-.6 11" />
      </>
    ),
    ticket: <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4zM14 6v12" />,
    user: (
      <>
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5 20a7 7 0 0 1 14 0" />
      </>
    ),
  };
  return (
    <svg className="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
