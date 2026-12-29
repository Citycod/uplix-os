import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UPLIX OS",
    short_name: "UPLIX",
    description: "A private space for personal growth.",
    start_url: "/app/today",
    scope: "/",
    display: "standalone",
    orientation: "any",
    categories: ["productivity", "lifestyle"],
    background_color: "#0c0f13",
    theme_color: "#0c0f13",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
    shortcuts: [
      { name: "Today", short_name: "Today", url: "/app/today", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Add", short_name: "Add", url: "/app/add", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
