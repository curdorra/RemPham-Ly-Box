import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Public catalog pages are crawlable; anything behind a login, the player and the API are not.
export default function robots(): MetadataRoute.Robots {
  if (SITE.prelaunch) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/watch/", "/account", "/my-list", "/profiles", "/login", "/signup"],
    },
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
