import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Archivo, Newsreader } from "next/font/google";
import { Header } from "@/components/Header";
import { LangProvider } from "@/components/LangProvider";
import { LEGAL_LINKS } from "@/components/LegalPage";
import { Logo } from "@/components/Logo";
import { TvMode } from "@/components/TvMode";
import { getMe, getTickets } from "@/lib/api-server";
import { translator } from "@/lib/i18n";
import { getLang } from "@/lib/lang-server";
import { FEATURES, SITE } from "@/lib/site";
import "./globals.css";

// Two families: Newsreader (optical sizes) carries titles; Archivo carries the UI, and its width axis
// gives the condensed section heads and the wide wordmark.
const newsreader = Newsreader({ subsets: ["latin", "latin-ext"], axes: ["opsz"], weight: "variable", variable: "--font-newsreader" });
const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], weight: "variable", variable: "--font-archivo" });

// "cover" lets the phone tab bar sit under the iPhone home indicator (it pads itself with safe-area-inset-bottom).
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#2f373a" };

const description = "Watch Mizo films online. Pay per film, no subscription, and gift tickets to friends.";

// icon.png, apple-icon.png and opengraph-image.png in this folder are picked up by Next automatically.
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description,
  openGraph: { siteName: SITE.name, type: "website", locale: "en_IN", description },
  twitter: { card: "summary_large_image" },
  // Pre-launch: keep every page out of search results (see SITE.prelaunch).
  ...(SITE.prelaunch && { robots: { index: false, follow: false } }),
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [me, lang] = await Promise.all([getMe().catch(() => null), getLang()]);
  const tickets = me ? await getTickets().catch(() => []) : [];
  const usable = tickets.filter((x) => !x.isGiftForOthers && x.state !== "EXPIRED").length;
  const t = translator(lang);
  return (
    <html lang="en" className={`${newsreader.variable} ${archivo.variable}`}>
      {/* Column layout keeps the footer at the bottom of short pages. */}
      <body className="flex min-h-screen flex-col max-lg:pb-[calc(64px+env(safe-area-inset-bottom))]">
        <LangProvider lang={lang}>
          <TvMode />
          <Header me={me} ticketCount={usable} />
          <main className="flex-1">{children}</main>
          <footer className="gutter mt-28 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] py-10 text-sm text-ink-3">
            <Logo />
            <nav aria-label="More" className="flex flex-wrap gap-x-6 gap-y-2">
              {FEATURES.openingNights && <Link href="/opening" className="hover:text-ink">{t("navOpening")}</Link>}
              {FEATURES.boxOffice && <Link href="/box-office" className="hover:text-ink">{t("navBoxOffice")}</Link>}
              {FEATURES.snacks && <Link href="/snacks" className="hover:text-ink">{t("navSnacks")}</Link>}
              <Link href="/cinema" className="hover:text-ink">{t("navCinema")}</Link>
            </nav>
            <nav aria-label="Policies" className="flex w-full flex-wrap gap-x-6 gap-y-2 order-last text-[13px]">
              {LEGAL_LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-ink">{l.label}</Link>
              ))}
            </nav>
            <p className="tracking-[.04em]">© {new Date().getFullYear()} {SITE.legalName} · Aizawl, Mizoram</p>
          </footer>
        </LangProvider>
      </body>
    </html>
  );
}
