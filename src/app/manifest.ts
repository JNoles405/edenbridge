import type { MetadataRoute } from "next";

// Lets phones install Edenbridge to the home screen, where it opens full
// screen like an app. public/sw.js keeps it working offline.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Edenbridge",
    short_name: "Edenbridge",
    description: "Grow a living city on the river valley of Edenbridge.",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0b0804",
    theme_color: "#0b0804",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
