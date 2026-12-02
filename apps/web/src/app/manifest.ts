import type { MetadataRoute } from "next";

// Lets phones "Add to Home Screen" with the RemPham'Ly mark and the site's slate colours.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RemPham'Ly Box",
    short_name: "RemPham'Ly",
    description: "Watch Mizo films online. Pay per film, no subscription.",
    start_url: "/",
    display: "standalone",
    background_color: "#2f373a",
    theme_color: "#2f373a",
    icons: [
      { src: "/icon.png", sizes: "192x192", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
