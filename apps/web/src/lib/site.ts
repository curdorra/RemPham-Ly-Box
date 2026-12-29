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
  /**
   * Pre-launch: the site works for anyone with the link (e.g. Razorpay's reviewer) but asks search engines
   * not to list it. Set SITE_PRELAUNCH=1 on Vercel; remove it on launch day.
   */
  prelaunch: process.env.SITE_PRELAUNCH === "1",
  /** Courts named in the Terms. */
  jurisdiction: "Aizawl, Mizoram",
  /** Shown as "Last updated" on every policy page. */
  policiesUpdated: "29 December 2026",
} as const;

/**
 * Features switched off for now (2026-12-02, user's call). Their pages 404, and links, nav tabs,
 * the home section and the checkout snack combo are hidden. The API and /admin screens still work.
 * Flip to true to bring one back.
 */
export const FEATURES = {
  snacks: false,
  openingNights: false,
  boxOffice: false,
} as const;
