import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, loadEnv, type Plugin } from "vite";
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

/**
 * Content-Security-Policy, solo nella build di produzione (GitHub Pages non permette header: va in un <meta>).
 * Il browser carica script, connessioni e frame solo dal sito e dai servizi Firebase/Google che servono davvero.
 */
function sicurezza(authDomain: string | undefined): Plugin {
  return {
    name: "content-security-policy",
    apply: "build",
    enforce: "post",
    transformIndexHtml(html) {
      const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
        (m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`,
      );
      const politica = [
        "default-src 'self'",
        `script-src 'self' ${inline.join(" ")} https://apis.google.com`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https://*.googleusercontent.com",
        "font-src 'self' data:",
        "connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebaseinstallations.googleapis.com https://www.googleapis.com https://apis.google.com https://content-firebaseappcheck.googleapis.com",
        `frame-src ${authDomain ? `https://${authDomain}` : ""} https://accounts.google.com https://apis.google.com`,
        "worker-src 'self'",
        "manifest-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; ");
      return html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${politica}" />`);
    },
  };
}

export default defineConfig(({ mode }) => ({
  // GitHub Pages: https://markco.github.io/pastaMadre/
  base: "/pastaMadre/",
  plugins: [
    react(),
    fogliDiCalcolo(),
    sicurezza({ ...process.env, ...loadEnv(mode, process.cwd(), "VITE_") }.VITE_FIREBASE_AUTH_DOMAIN),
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
        background_color: "#f6f5ef",
        theme_color: "#6f9a7e",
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
          react: ["react", "react-dom", "react-router"],
        },
      },
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    exclude: ["tests/regole/**"],
  },
}));
