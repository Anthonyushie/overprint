import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { once } from "node:events";
import { pathToFileURL } from "node:url";
const types = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  json: "application/json",
};
export async function preview(port = 0) {
  const server = createServer(async (req, res) => {
    const pathname = new URL(req.url, "http://localhost").pathname;
    const file = pathname === "/" ? "index.html" : pathname.slice(1);
    if (!/^(library\/)?[a-z0-9-]+\.(html|js|css|woff2|json)$/.test(file))
      return res.writeHead(404).end();
    try {
      const bytes = await readFile(new URL("../dist/" + file, import.meta.url));
      res
        .writeHead(200, {
          "Content-Type": types[file.split(".").pop()],
          "Cache-Control": "no-store",
        })
        .end(bytes);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  return { server, url: "http://127.0.0.1:" + server.address().port + "/" };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log((await preview(Number(process.argv[2] || 4173))).url);
