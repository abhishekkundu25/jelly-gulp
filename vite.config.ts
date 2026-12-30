import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { rolldown } from "rolldown";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

const ROOT = import.meta.dirname;

/** What the first picture needs is part of the page: the loading screen and all styles. Nothing has to be waited for. */
const inside: Plugin = {
  name: "inside",
  transformIndexHtml: {
    order: "pre",
    async handler(html) {
      const [tag, , file] = /<script data-inline="(\/?)([^"]+)"><\/script>/.exec(html) ?? [];
      if (!tag) return html;
      const bundle = await rolldown({ input: join(ROOT, file!), platform: "browser" });
      const { output: [{ code }] } = await bundle.generate({ format: "iife", minify: true });
      return html.replace(tag, () => `<script>${code.replaceAll("</script", "<\\/script")}</script>`);
    },
  },
};
const styles: Plugin = {
  name: "styles",
  apply: "build",
  enforce: "post",
  transformIndexHtml: {
    order: "post",
    handler: (html, { bundle }) => html.replace(/\s*<link rel="stylesheet"[^>]*href="\.\/([^"]+)">/g, (_, name: string) => {
      const file = bundle![name]!;
      delete bundle![name];
      return `\n  <style>${file.type === "asset" ? String(file.source).trim() : ""}</style>`;
    }),
  },
};

/** Writes the worker that keeps the game for when there is no net. Every build has a name of its own. */
const offline: Plugin = {
  name: "offline",
  apply: "build",
  enforce: "post",
  writeBundle({ dir }, bundle) {
    const files = [...Object.keys(bundle).filter((name) => name.startsWith("assets/")), "index.html"];
    const hash = createHash("sha256");
    for (const file of files) hash.update(file).update(readFileSync(join(dir!, file)));
    writeFileSync(join(dir!, "sw.js"), readFileSync(join(ROOT, "src/sw.js"), "utf8")
      .replace('"VERSION"', JSON.stringify(hash.digest("hex").slice(0, 16)))
      .replace('["FILES"]', JSON.stringify(files.map((file) => (file === "index.html" ? "./" : file)))));
  },
};

/** Takes notes, spaces and needless noughts out of shaders. Next to + and - they stay, where two of them in a row would be another sign. */
export const shaders: Plugin = {
  name: "shaders",
  apply: "build",
  transform(code, id) {
    if (!id.endsWith(".glsl?raw")) return;
    return code.replace(/"(?:[^"\\]|\\.)*"/, (text) => JSON.stringify((JSON.parse(text) as string)
      .split("\n").map((line) => line.replace(/\/\/.*/, "").replace(/\s+/g, " ").trim()).filter(Boolean)
      .map((line) => (line.startsWith("#") ? line : line.replace(/ ?([=*/<>,;(){}?:&|!]) ?/g, "$1"))).join("\n")
      .replace(/([;{}])\n(?!#)/g, "$1").replace(/(?<![\w.])0\.(\d)/g, ".$1").replace(/(?<![\w.])(\d+\.\d*?)0+(?![\d.])/g, "$1")));
  },
};

export default defineConfig({
  base: "./",
  plugins: [shaders, inside, styles, offline],
  test: { dir: "tests", setupFiles: ["tests/setup.ts"], testTimeout: 240000 /* only against a hang: on a busy machine all takes several times as long */ },
  build: {
    modulePreload: { polyfill: false, // Whatever comes later finds all that it hangs on there already.
      resolveDependencies: (_, files, { hostType }) => (hostType === "html" ? files : []) },
    target: "es2023",
    chunkSizeWarningLimit: 700,
    // Four files that arrive one after the other on a slow line. Each is something to eat (src/page/loading). Those of the later levels (looks/deep, looks/lands) come when they are near, what you become (looks/later) and the juice of a burst (water/juice) right after the start.
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: "rules", test: /src\/(core|contract|guard|late|rules\/(?!later|swarm|tables|leap|ice|springs|kraken|currents|dark|arrives)|seas\/(?!later|bars|levels|lands|rounds|place|soda|whole|coral|kelp))/ }, { name: "looks", test: /src\/(looks\/(?!deep|lands|flyer|later|flash|thick|shoals|(?:pool|gummy|kinds|shark|whale|corsair|eel|pearl|ring|bottle|parasol|star|lochie|carp|silver)\.ts)|picture\/)/ }, { name: "bodies", test: /src\/(body\/(?!tremble|hunted|whole)|water\/(?!juice|layer-later|spring|stream|song))/ }] } } },
  },
});
