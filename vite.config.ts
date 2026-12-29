import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/** Takes notes and spaces out of shaders. Next to + and - they stay, where two of them in a row would be another sign. */
export const shaders: Plugin = {
  name: "shaders",
  apply: "build",
  transform(code, id) {
    if (!id.endsWith(".glsl?raw")) return;
    return code.replace(/"(?:[^"\\]|\\.)*"/, (text) => JSON.stringify((JSON.parse(text) as string)
      .split("\n").map((line) => line.replace(/\/\/.*/, "").replace(/\s+/g, " ").trim()).filter(Boolean)
      .map((line) => (line.startsWith("#") ? line : line.replace(/ ?([=*/<>,;(){}?:&|!]) ?/g, "$1"))).join("\n")
      .replace(/([;{}])\n(?!#)/g, "$1")));
  },
};

export default defineConfig({
  base: "./",
  plugins: [shaders],
  test: { dir: "tests", testTimeout: 60000 },
  build: { target: "es2023", chunkSizeWarningLimit: 700 },
});
