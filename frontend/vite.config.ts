import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // injectManifest: we write our own SW (src/sw.ts); the plugin compiles it
      // and replaces self.__WB_MANIFEST with every Vite-hashed asset at build time.
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      // Don't auto-register or auto-skip-waiting — notifications.ts handles
      // registration, and the SW waits for an explicit SKIP_WAITING message.
      registerType: "prompt",
      // devOptions disabled: the plugin generates /dev-sw.js in dev mode (not /sw.js),
      // causing a MIME-type error when notifications.ts registers /sw.js.
      // public/sw.js handles dev-mode push notifications; src/sw.ts is the
      // production SW compiled by this plugin at build time.
      devOptions: { enabled: false },
      // We manage public/manifest.json ourselves
      manifest: false,
      injectManifest: {
        // Precache everything Vite emits (hashed bundles + static assets)
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webp,woff,woff2}"],
        globIgnores: ["**/node_modules/**"],
      },
    }),
  ],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true,
      },
    },
  },
});
