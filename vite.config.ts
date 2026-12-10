import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: process.env["GITHUB_PAGES"] === "true" ? "/medstock-early-warning/" : "/",
  plugins: [
    tailwindcss(),
    tanstackStart({
      server: { entry: "server" },
      prerender: {
        enabled: true,
        autoStaticPathsDiscovery: true,
        crawlLinks: true,
        outputPath: "dist/client",
        autoSubfolderIndex: true,
      },
    }),
    viteReact(),
  ],
  resolve: { tsconfigPaths: true },
});
