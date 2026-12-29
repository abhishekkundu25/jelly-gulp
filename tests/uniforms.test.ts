import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const files = (end: string): string[] => ["src/looks", "src/body", "src/water", "src/picture"].flatMap((folder) => readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(end)).map((name) => readFileSync(`${folder}/${name}`, "utf8")));

// The types do not know what a shader asks for, and one number that is missing leaves the whole page empty.
it("gives every shader all the numbers that it asks for", () => {
  // To set one is not to have it.
  const script = files(".ts").join("\n").replace(/\["\w+"\]!/g, ""), asked = new Set(files(".glsl").flatMap((text) => [...text.matchAll(/^uniform (?:highp )?\w+ ([^;]+);/gm)].flatMap(([, names]) => names!.split(",").map((name) => name.trim().replace(/\[.*/, "")))));
  const missing = [...asked].filter((name) => !new RegExp(`\\b${name}: \\{|"${name}"[,\\]]`).test(script));
  expect(asked.size).toBeGreaterThan(30), expect(missing).toEqual([]);
});
