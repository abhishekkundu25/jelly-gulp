// Usage: node native/juice/build.mjs
// Compiles the juice that flies about in the water and embeds it in src/water/juice-module.ts, so that every bundler and plain Node can load it.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { embed } from "./embed.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
execFileSync("cargo", ["build", "--release", "--target", "wasm32-unknown-unknown"], {
  cwd: here, stdio: "inherit",
  env: { ...process.env, RUSTFLAGS: "-C target-feature=+simd128" },
});
embed(readFileSync(`${here}target/wasm32-unknown-unknown/release/juice.wasm`), `${here}../../src/water/juice-module.ts`, "native/juice/build.mjs from native/juice/src");
