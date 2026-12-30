// Who gives away more than it is worth stays small.
import { expect, it } from "vitest";
import { dashes } from "./dash.ts";

it("gives nothing to those who mash it, and keeps those small who pump it", () => {
  const never = dashes("middle", "never", 24, 200);
  expect(dashes("middle", "mashes", 24, 200).width).toBeLessThan(1.03 * never.width), expect(dashes("middle", "pumps", 24, 200).width).toBeLessThan(1.2);
}, 600000);
