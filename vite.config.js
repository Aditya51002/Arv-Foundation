import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const PLACEHOLDER_ORIGIN = "https://arv-foundation.example.com";

function seoOriginPlugin() {
  // TODO: Set VITE_SITE_URL in Vercel / CI build environment to your live domain
  const siteOrigin = (process.env.VITE_SITE_URL || PLACEHOLDER_ORIGIN).replace(/\/+$/, "");

  return {
    name: "seo-origin-replace",
    transformIndexHtml(html) {
      return html.replaceAll(PLACEHOLDER_ORIGIN, siteOrigin);
    },
    closeBundle() {
      if (siteOrigin === PLACEHOLDER_ORIGIN) return;
      for (const fileName of ["robots.txt", "sitemap.xml"]) {
        const outPath = path.resolve(process.cwd(), "dist", fileName);
        if (fs.existsSync(outPath)) {
          const content = fs.readFileSync(outPath, "utf8");
          fs.writeFileSync(outPath, content.replaceAll(PLACEHOLDER_ORIGIN, siteOrigin), "utf8");
        }
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), seoOriginPlugin()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
        secure: false,
      },
    },
  },
  optimizeDeps: {
    force: true,
  },
});
