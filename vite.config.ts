import { resolve } from "node:path";
import type { Plugin } from "vite";
import { defineConfig } from "vite";

/** Keep stylesheet before the module script to avoid a flash of unstyled content. */
function stylesBeforeModule(): Plugin {
  return {
    name: "styles-before-module",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const links = [...html.matchAll(/<link rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
        const scripts = [...html.matchAll(/<script type="module"[^>]*><\/script>/g)].map(
          (m) => m[0]
        );
        if (!links.length || !scripts.length) return html;

        let out = html;
        for (const tag of [...links, ...scripts]) {
          out = out.replace(tag, "");
        }
        const injectAfter =
          out.match(/<\/style>\s*(?=<link rel="stylesheet")/)?.[0] ??
          out.match(/<\/style>\s*(?=<link rel="alternate")/)?.[0];
        if (injectAfter) {
          return out.replace(injectAfter, `${injectAfter}${links.join("\n    ")}\n    ${scripts.join("\n    ")}\n    `);
        }
        return out.replace(
          "</title>",
          `</title>\n    ${links.join("\n    ")}\n    ${scripts.join("\n    ")}`
        );
      },
    },
  };
}

export default defineConfig({
  plugins: [stylesBeforeModule()],
  root: ".",
  publicDir: "public",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        fr: resolve(__dirname, "fr/index.html"),
      },
    },
  },
  server: {
    port: 5173,
    open: false,
    headers: {
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  },
  preview: {
    headers: {
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  },
});
