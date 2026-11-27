// Servidor local que imita a Vercel: sirve /public y ejecuta /api/*.js
// Uso: npm run dev  →  http://localhost:3000
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const PORT = process.env.PORT || 3000;
const ROOT = new URL(".", import.meta.url).pathname;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };

http.createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  if (path.startsWith("/api/")) {
    res.status = (c) => ((res.statusCode = c), res);
    res.send = (b) => res.end(b);
    res.json = (o) => (res.setHeader("Content-Type", "application/json"), res.end(JSON.stringify(o)));
    try {
      const mod = await import(join(ROOT, "api", path.slice(5).replace(/\W/g, "") + ".js"));
      return mod.default(req, res);
    } catch {
      res.statusCode = 404;
      return res.end("not found");
    }
  }
  // como Vercel con cleanUrls: /acerca sirve acerca.html
  const clean = path === "/" ? "/index.html" : extname(path) ? path : path + ".html";
  const file = join(ROOT, "public", normalize(clean));
  try {
    const body = await readFile(file);
    res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream");
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end("not found");
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
