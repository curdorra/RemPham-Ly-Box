/**
 * Public facts about the business, used by the policy pages, the footer, robots.txt and the sitemap.
 * CHECK BEFORE LAUNCH: Razorpay compares these with the details on the merchant account.
 */
export const SITE = {
  name: "RemPham'Ly Box",
  /** Canonical origin. Set SITE_URL on Vercel while the custom domain is detached. */
  url: (process.env.SITE_URL ?? "https://remphamly.com").replace(/\/$/, ""),
  /** The legal entity that sells the tickets (must match the Razorpay account). */
  legalName: "RemPhamLy Cinema",
  email: "info@remphamly.com",
  phone: "" as string, // e.g. "+91 98xxx xxxxx"; the contact page hides it while empty
  address: ["Aizawl, Mizoram", "India"],
  /** Courts named in the Terms. */
  jurisdiction: "Aizawl, Mizoram",
  /** Shown as "Last updated" on every policy page. */
  policiesUpdated: "2 December 2026",
} as const;
