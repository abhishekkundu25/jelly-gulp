// Whoever left a run in a version that was published finds it again in this one: as far, as large, as what they had become, with all that they had found.
// The files in tests/kept were written by those versions themselves (scripts/keeps.mjs) and are never changed.
import { readdirSync, readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { load as loadFinds } from "../src/finds/keep.ts";
import { LIST } from "../src/finds/list.ts";
import { load, long } from "../src/page/keep.ts";
import { createRules } from "../src/rules/index.ts";
import { HANDS } from "./hands.ts";

interface Left { readonly name: string; readonly storage: Readonly<Record<string, string>>; readonly was: { readonly depth: number; readonly place: number; readonly form: number; readonly size: number; readonly width: number; readonly pearls: number; readonly time: number; readonly found: readonly string[] } }
const folder = new URL("./kept/", import.meta.url), versions = readdirSync(folder).filter((name) => name.endsWith(".json"));
afterEach(() => void vi.unstubAllGlobals());

it("has a run of each version that was published", () => expect(versions).toEqual(expect.arrayContaining(["0.1.0.json", "0.1.1.json", "0.1.2.json"])));
for (const version of versions) for (const { name, storage, was } of JSON.parse(readFileSync(new URL(version, folder), "utf8")) as readonly Left[]) it(`goes on with a run of ${version.replace(".json", "")}: ${name}`, () => {
  vi.stubGlobal("localStorage", { getItem: (key: string) => storage[key] ?? null, setItem: () => {} });
  const { run, knows, runs } = load(), finds = loadFinds();
  expect(run).not.toBeNull(), expect(runs).toBeGreaterThan(0), expect(Array.isArray(knows)).toBe(true);
  // A find that has another name one day would be lost.
  expect(finds.found).toEqual(was.found);
  for (const id of finds.found) expect(LIST.map((one) => one.id)).toContain(id);

  const rules = createRules({ seed: 1, aspect: 1.6, kept: run }), { truth } = rules, { you, depth, place, form } = truth;
  expect({ depth, place, form, pearls: you.pearls, size: long(truth.size), now: long(truth.now) }).toEqual({ depth: was.depth, place: was.place, form: was.form, pearls: was.pearls, size: long(was.size), now: long(was.size) });
  expect(you.width).toBeCloseTo(was.width, 5), expect(truth.time).toBeCloseTo(was.time, 5);

  // And it can be played on, and be left again.
  const by = HANDS["middle"]!(3);
  let arms = 0, meals = 0;
  rules.press();
  for (let i = 0; i < 60 * 40; i++) for (const event of rules.step(1 / 60, by(rules, 1 / 60))) if (event.kind === "gulp") meals++; else if (event.kind === "arm" && event.state === "comes") arms++;
  expect(Number.isFinite(you.x + you.y + you.width + truth.size)).toBe(true), expect(meals).toBeGreaterThan(5), expect(truth.size).toBeGreaterThanOrEqual(was.size);
  if (truth.sea.isFight) expect(arms).toBeGreaterThan(0);
  expect(rules.keep()?.depth ?? was.depth).toBeGreaterThanOrEqual(was.depth);
});
