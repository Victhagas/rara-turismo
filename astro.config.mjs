import { writeFile } from "node:fs/promises";
import { defineConfig } from "astro/config";

const [owner, repository] = process.env.GITHUB_REPOSITORY?.split("/") ?? [];
const githubPreview = process.env.PUBLIC_GITHUB_PREVIEW === "true";
const officialSite = githubPreview ? undefined : process.env.RARA_SITE_URL?.trim();

if (officialSite) {
  const url = new URL(officialSite);
  if (url.protocol !== "https:" || url.href !== `${url.origin}/`) {
    throw new Error("RARA_SITE_URL deve ser a origem HTTPS do site, sem caminho ou parâmetros.");
  }
}

const pages = githubPreview && owner && repository;
export default defineConfig({
  site: pages ? `https://${owner.toLowerCase()}.github.io` : officialSite || undefined,
  base: pages ? `/${repository}` : "/",
  trailingSlash: "always",
  // The production content security policy permits only external scripts and styles.
  build: { inlineStylesheets: "never" },
  vite: { build: { assetsInlineLimit: 0 } },
  integrations: [{
    name: "rara-sitemap",
    hooks: {
      "astro:build:done": async ({ dir, pages }) => {
        if (!officialSite) return;
        const entries = pages.map(({ pathname }) => {
          const url = new URL(pathname, officialSite);
          return `  <url><loc>${url.href}</loc></url>`;
        });
        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...entries,
          "</urlset>",
        ].join("\n");
        await writeFile(new URL("sitemap.xml", dir), xml);
        await writeFile(new URL("robots.txt", dir), `User-agent: *\nAllow: /\nSitemap: ${new URL("/sitemap.xml", officialSite)}\n`);
      },
    },
  }],
});
