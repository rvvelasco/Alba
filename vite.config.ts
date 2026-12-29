import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
const base = process.env.ALBA_BASE || "/";
export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: "script",
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,webp,png,woff2}"],
        importScripts: ["./push.js"],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
      },
      manifest: {
        name: "alba · Tu día, en orden.",
        short_name: "alba",
        lang: "es",
        description: "Tareas, notas y agenda personal",
        start_url: base,
        scope: base,
        display: "standalone",
        theme_color: "#fafaf9",
        background_color: "#fafaf9",
        icons: [192, 512, 512].map((s, i) => ({
          src: base + "icon-" + s + ".png",
          sizes: s + "x" + s,
          type: "image/png",
          purpose: i === 2 ? "maskable" : "any",
        })),
      },
    }),
  ],
});
