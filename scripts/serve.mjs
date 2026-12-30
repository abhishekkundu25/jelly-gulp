// Builds the game and serves it packed as on a real host, on this machine only.
import { rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";
import { build, createServer as createVite } from "vite";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".wasm": "application/wasm", ".json": "application/json" };
/** A server of the source in the same process would make it one for development, without its worker. */
const makes = (options) => { process.env.NODE_ENV = "production"; return build({ logLevel: "error", build: { emptyOutDir: true, ...options } }); };
/** `sent` is what went over the line until now, in bytes. `publish` puts another version there, in which every file has another name, and those of the first one are gone at once. */
export async function serve() {
  // One for each process, so that several can check at once.
  const folder = `.builds/check-${process.pid}`;
  process.once("exit", () => rmSync(folder, { recursive: true, force: true }));
  await makes({ outDir: folder });
  let online = folder;
  const told = { url: "", folder, sent: 0, files: [], close: () => server.close(), async publish() {
    const next = `${folder}-next`, names = "assets/[name]-[hash]-next.js";
    process.once("exit", () => rmSync(next, { recursive: true, force: true }));
    await makes({ outDir: next, rolldownOptions: { output: { entryFileNames: names, chunkFileNames: names } } }), online = next;
  } };
  const server = createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(request.url.split("?")[0]));
    try {
      const file = path.endsWith("/") ? `${path}index.html` : path, type = TYPES[extname(file)] ?? "application/octet-stream", body = await readFile(join(online, file)), isPacked = !/image|font/.test(type), sends = isPacked ? gzipSync(body, { level: 9 }) : body;
      (told.sent += sends.length), told.files.push([file, sends.length]);
      response.writeHead(200, { "content-type": type, ...(isPacked && { "content-encoding": "gzip" }) }).end(sends);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return Object.assign(told, { url: `http://127.0.0.1:${server.address().port}/` });
}
/** Serves the source as it is, for scripts that need parts of it by name. */
export async function serveSource() {
  const vite = await createVite({ logLevel: "error", server: { port: 0, host: "127.0.0.1", hmr: false, watch: null } });
  await vite.listen();
  return { url: `http://127.0.0.1:${vite.httpServer.address().port}/`, close: () => vite.close() };
}
/** Serves a build as it lies there, and changes nothing in it. `shows` puts another one in its place, `ends` takes the server away altogether. */
export async function serveBuilt(folder) {
  let online = folder;
  const server = createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(request.url.split("?")[0])), file = path.endsWith("/") ? `${path}index.html` : path;
    try { const body = await readFile(join(online, file)); response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body); } catch { response.writeHead(404).end(); }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close(), shows(folder) { online = folder; }, ends: () => (server.closeAllConnections(), new Promise((done) => server.close(done))) };
}
