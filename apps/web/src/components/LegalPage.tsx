import Link from "next/link";
import { SITE } from "@/lib/site";

export const LEGAL_LINKS = [
  { href: "/terms", label: "Terms of Use" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refunds", label: "Refunds & Cancellations" },
  { href: "/shipping", label: "Shipping & Delivery" },
  { href: "/contact", label: "Contact Us" },
] as const;

/** Shell for the policy pages: heading, last-updated line, prose, and links to the other policies. */
export function LegalPage({ title, intro, children, updated = true }: { title: string; intro?: string; children: React.ReactNode; updated?: boolean }) {
  return (
    <article className="gutter pt-36">
      <div className="lbl rule-after flex items-center gap-2.5 text-gold">{SITE.name}</div>
      <h1 className="display mt-4 text-[clamp(36px,5vw,56px)]">{title}</h1>
      {updated && <p className="mt-3 text-sm text-ink-3">Last updated {SITE.policiesUpdated}</p>}
      <div className="legal mt-10">
        {intro && <p className="text-lg text-ink">{intro}</p>}
        {children}
      </div>
      <nav aria-label="Policies" className="mt-16 flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--line)] pt-6 text-sm text-ink-3">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-ink">{l.label}</Link>
        ))}
      </nav>
    </article>
  );
}

export function Mail() {
  return <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;
}
