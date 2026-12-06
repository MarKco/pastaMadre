import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// I fogli di calcolo stanno in foglio-di-calcolo/: li serviamo come download senza duplicarli nel repository.
const DOWNLOAD = ["Pasta_Madre_Rinfreschi.xlsx", "Pasta_Madre_Rinfreschi.ods"];
const MIME: Record<string, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
};

function fogliDiCalcolo(): Plugin {
  return {
    name: "fogli-di-calcolo",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const nome = DOWNLOAD.find((f) => req.url?.endsWith(`/download/${f}`));
        if (!nome) return next();
        res.setHeader("Content-Type", MIME[nome.split(".").pop()!]);
        res.end(readFileSync(resolve(__dirname, "foglio-di-calcolo", nome)));
      });
    },
    generateBundle() {
      for (const nome of DOWNLOAD) {
        this.emitFile({ type: "asset", fileName: `download/${nome}`, source: readFileSync(resolve(__dirname, "foglio-di-calcolo", nome)) });
      }
    },
  };
}

export default defineConfig({
  // GitHub Pages: https://markco.github.io/pastaMadre/
  base: "/pastaMadre/",
  plugins: [
    react(),
    fogliDiCalcolo(),
    VitePWA({
      // "prompt": niente ricarica automatica mentre si scrive, si mostra un avviso "Aggiorna"
      registerType: "prompt",
      includeAssets: ["icona.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Pasta Madre – calcolo dei rinfreschi",
        short_name: "Pasta Madre",
        description: "Quanta pasta madre rinfrescare per avere abbastanza per gli impasti e la riserva di domani.",
        lang: "it",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#fbf6ee",
        theme_color: "#a0692b",
        icons: [
          { src: "icona-192.png", sizes: "192x192", type: "image/png" },
          { src: "icona-512.png", sizes: "512x512", type: "image/png" },
          { src: "icona-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "icona.svg", sizes: "any", type: "image/svg+xml" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ["firebase/app", "firebase/auth", "firebase/firestore", "firebase/app-check"],
          react: ["react", "react-dom", "react-router-dom"],
        },
      },
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    exclude: ["tests/regole/**"],
  },
});
