import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleContact } from "./lib/contact.mjs";

try {
  process.loadEnvFile(".env");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const publicRoot = path.resolve(projectRoot, "dist");
const mime = {
  ".glb": "model/gltf-binary",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml"
};

const port = Number(process.env.PORT) || 4174;
const host = process.env.HOST || "127.0.0.1";
http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    if (pathname === "/api/contact") return await handleContact(request, response);
    const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
    let target = path.resolve(publicRoot, relativePath);
    if (target !== publicRoot && !target.startsWith(publicRoot + path.sep)) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    if ((await stat(target)).isDirectory()) target = path.join(target, "index.html");
    const body = await readFile(target);
    response.writeHead(200, {
      "Content-Type": mime[path.extname(target).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
  }
}).listen(port, host, () => {
  console.log(`GELSENE preview ready at http://${host}:${port}`);
});
