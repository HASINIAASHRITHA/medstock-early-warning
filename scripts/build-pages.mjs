import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";

const port = 4173;
const basePath = "/medstock-early-warning/";
const outputDir = new URL("../dist/client/", import.meta.url);

const preview = spawn(
  "npm",
  ["run", "preview", "--", "--host", "127.0.0.1", "--port", String(port)],
  {
    cwd: new URL("..", import.meta.url),
    stdio: "ignore",
  },
);

async function waitForPage(url) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch {
      // Preview server may not be ready yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

try {
  const url = `http://127.0.0.1:${port}${basePath}`;
  const response = await waitForPage(url);
  const html = await response.text();

  await mkdir(outputDir, { recursive: true });
  await writeFile(new URL("index.html", outputDir), html);
  await writeFile(new URL("404.html", outputDir), html);
  console.log(`Generated static Pages entry from ${url}`);
} finally {
  preview.kill("SIGTERM");
}
