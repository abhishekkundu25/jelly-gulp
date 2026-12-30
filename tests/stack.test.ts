import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

/** All files of the game. */
const files = (at: string): string[] => readdirSync(at, { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? files(join(at, one.name)) : one.name.endsWith(".ts") ? [join(at, one.name)] : []));

// A phone has room for some 100,000 arguments, a computer for 700,000. The turtle has 116,844 corners: handed over as arguments they stopped the picture on an iPhone, and nowhere else.
it("never hands the points of a shape over as arguments", () => {
  const src = join(import.meta.dirname, "../src"), wrong = files(join(src, "looks")).filter((file) => /(?:\.of|push|splice|unshift|concat|apply)\([^()]*\.\.\.(?:\w+\.)*(?:index|position|normal|colour|place|loose|seen|corners)\b/.test(readFileSync(file, "utf8")));
  expect(wrong).toEqual([]);
});

it("makes the largest shapes with as little room as a phone has", () => {
  const script = `import { bring, shapeOf } from ${JSON.stringify(join(import.meta.dirname, "../src/looks/index.ts"))}; const kinds = ["turtle", "ancient", "nautilus", "lighthouse", "toybed", "cloak"]; await bring(kinds); console.log(kinds.map((kind) => shapeOf(kind).index.length).join());`;
  const told = execFileSync(process.execPath, ["--stack-size=400", "--input-type=module", "-e", script], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  expect(told.trim().split(",").map(Number).every((many) => many > 60000)).toBe(true);
});
