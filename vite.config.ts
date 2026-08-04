import fs from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const CONTENT_VERSION = "0.2.0";
const APP_VERSION = (JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf-8")) as { version: string }).version;

function contentPackagePlugin(contentRoot: string): Plugin {
  const packageRoot = path.resolve(contentRoot, CONTENT_VERSION);

  return {
    name: "abc-content-package",
    configureServer(server) {
      server.middlewares.use(
        `/content/${CONTENT_VERSION}`,
        (request: IncomingMessage, response: ServerResponse, next: () => void) => {
          const relativePath = decodeURIComponent((request.url ?? "/").split("?")[0]).replace(/^\/+/, "");
          const candidate = path.resolve(packageRoot, relativePath || "manifest.json");
          if (!candidate.startsWith(`${packageRoot}${path.sep}`) && candidate !== packageRoot) {
            response.statusCode = 403;
            response.end("Forbidden");
            return;
          }
          if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
            next();
            return;
          }
          response.setHeader("Content-Type", contentType(candidate));
          fs.createReadStream(candidate).pipe(response);
        },
      );
    },
    closeBundle() {
      if (!fs.existsSync(packageRoot)) {
        throw new Error(`Missing content package: ${packageRoot}`);
      }
      const destination = path.resolve("dist/content", CONTENT_VERSION);
      fs.cpSync(packageRoot, destination, { recursive: true });
    },
  };
}

function contentType(filePath: string): string {
  const extension = path.extname(filePath).toLowerCase();
  return (
    {
      ".json": "application/json; charset=utf-8",
      ".png": "image/png",
      ".webp": "image/webp",
      ".svg": "image/svg+xml",
    }[extension] ?? "application/octet-stream"
  );
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const contentRoot = env.ABC_CONTENT_PACKAGE_DIR || ".content-cache";

  return {
    base: "./",
    plugins: [
      react(),
      contentPackagePlugin(contentRoot),
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: [],
        manifest: {
          name: "ABC Volley Studio",
          short_name: "ABC Volley",
          description: "Knowledge base per le schede di allenamento",
          theme_color: "#102a2a",
          background_color: "#f4f1e8",
          display: "standalone",
          lang: "it",
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,json,webp,png,svg}"],
          globIgnores: [
            "content/*/assets/full/**",
            "content/*/assets/diagrams/**",
            "content/*/assets/source-previews/**",
          ],
          runtimeCaching: [
            {
              urlPattern: /\/content\/.*\/assets\/full\//,
              handler: "CacheFirst",
              options: {
                cacheName: "abc-full-assets",
                expiration: { maxEntries: 250, maxAgeSeconds: 60 * 60 * 24 * 365 },
              },
            },
          ],
        },
      }),
    ],
    define: {
      __ABC_CONTENT_VERSION__: JSON.stringify(CONTENT_VERSION),
      __ABC_APP_VERSION__: JSON.stringify(APP_VERSION),
    },
    server: {
      watch: {
        ignored: [
          "**/src-tauri/target/**",
          "**/src-tauri/gen/**",
          "**/artifacts/**",
          "**/test-results/**",
          "**/playwright-report/**",
        ],
      },
    },
    build: {
      target: "es2022",
    },
    test: {
      environment: "jsdom",
      setupFiles: "./src/test/setup.ts",
      exclude: ["tests/e2e/**", "node_modules/**", "dist/**"],
      coverage: { reporter: ["text", "html"] },
    },
  };
});
