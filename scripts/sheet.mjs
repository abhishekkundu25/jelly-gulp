// Puts pictures side by side: node scripts/sheet.mjs <out.jpg> <columns> <wide> <picture...>
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
const [out, columns, wide, ...files] = process.argv.slice(2), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: columns * wide, height: 100 } });
await page.setContent(`<style>body{margin:0;background:#000;display:grid;grid-template-columns:repeat(${columns},${wide}px);gap:2px 0}img{width:100%;display:block}</style>${files.map((file) => `<img src="data:image/jpeg;base64,${readFileSync(file).toString("base64")}">`).join("")}`);
await page.waitForFunction(() => [...document.images].every((image) => image.complete));
writeFileSync(out, await page.screenshot({ type: "jpeg", quality: 90, fullPage: true }));
await browser.close();
