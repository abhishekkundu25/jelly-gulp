// What a merge has lost: node scripts/lost.mjs [merge, or a range as in v1..HEAD, usually the last one]. It tells each line in src that one of the two sides had brought, and that is nowhere in the game any more.
// What was changed on purpose while joining is told too: it is for somebody to read, and no part of the check.
import { execFileSync } from "node:child_process";
const git = (...all) => { try { return execFileSync("git", all, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
const [what = "HEAD"] = process.argv.slice(2), isCode = (file) => /\.(ts|glsl|css|js)$/.test(file) && !file.includes("loading/"), lines = (text) => text.split("\n").map((line) => line.trim()).filter((line) => line.length > 3);
const merges = what.includes("..") ? git("rev-list", "--merges", what).split("\n").filter(Boolean) : [git("rev-list", "--merges", "-1", what).trim()].filter(Boolean);
const now = new Set(git("ls-tree", "-r", "--name-only", "HEAD", "src").split("\n").filter(isCode).flatMap((file) => lines(git("show", `HEAD:${file}`))));
for (const merge of merges) {
  const [, ...sides] = git("rev-list", "--parents", "-1", merge).trim().split(" "), base = git("merge-base", ...sides).trim();
  let many = 0;
  console.log(git("log", "-1", "--format=%h %s", merge).trim());
  for (const [i, side] of sides.entries()) for (const file of git("diff", "--name-only", base, side, "--", "src").split("\n").filter(isCode)) {
    const before = new Set(lines(git("show", `${base}:${file}`)));
    for (const line of lines(git("show", `${side}:${file}`))) if (!before.has(line) && !now.has(line)) many++, console.log(`  ${i ? "theirs" : "ours  "} ${file}\n         ${line.slice(0, 300)}`);
  }
  if (!many) console.log("  nothing");
}
