import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = join(process.cwd(), "dist");
const port = Number(process.env.PORT || process.argv[2] || 5182);

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host}`);
    const requested = normalize(url.pathname === "/" ? "/index.html" : url.pathname);
    const filePath = requested.startsWith("\\..") || requested.startsWith("/..") ? join(root, "index.html") : join(root, requested);
    let servedPath = filePath;
    let content = await readFile(filePath).catch(async () => {
      servedPath = join(root, "index.html");
      return readFile(servedPath);
    });
    res.writeHead(200, { "Content-Type": types[extname(servedPath)] || "application/octet-stream" });
    res.end(content);
  } catch (error) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(error.message);
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`UseAssistIA frontend em http://127.0.0.1:${port}`);
});
