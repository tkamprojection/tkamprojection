import path from "path";

const webAppDir = path.resolve(import.meta.dir, "web-app");
const port = Number(process.env.PORT ?? 3000);

const server = Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    const requestPath = url.pathname === "/" ? "/index.html" : url.pathname;
    const decodedPath = decodeURIComponent(requestPath).replace(/^\/+/, "");
    const filePath = path.resolve(webAppDir, decodedPath);

    if (filePath !== webAppDir && !filePath.startsWith(`${webAppDir}${path.sep}`)) {
      return new Response("Forbidden", { status: 403 });
    }

    const file = Bun.file(filePath);
    if (await file.exists()) {
      return new Response(file);
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`TKAM.PROJECTION Bun dev server running at ${server.url}`);
