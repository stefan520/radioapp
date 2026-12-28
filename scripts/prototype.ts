// PROTOTYPE, throwaway: serves the real app with the slideshow variants switched on.
// It never touches dist/ or the production page.
const port = Number(process.env.PORT ?? 4178), api = port + 1;
process.env.PORT = String(api);
await import("../docker/server.ts");
const page = async () => (await Bun.file("index.html").text())
  .replace("</head>", '<link rel="stylesheet" href="/src/slideshow.prototype.css" /></head>')
  .replace('src="/src/app.js"', 'src="/src/slideshow.prototype.js"');
Bun.serve({
  port,
  async fetch(request) {
    const url = new URL(request.url), path = decodeURIComponent(url.pathname);
    if (path === "/") return new Response(await page(), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    if (path.startsWith("/api/")) return fetch(`http://127.0.0.1:${api}${path}${url.search}`, { method: request.method, headers: { "Content-Type": "application/json" }, body: request.method === "POST" ? await request.text() : undefined });
    // No service worker here: it would cache the variants.
    if (path === "/sw.js" || path.includes("..")) return new Response("Not Found", { status: 404 });
    const file = Bun.file(path.startsWith("/src/") ? `.${path}` : `public${path}`);
    return await file.exists() ? new Response(file, { headers: { "Cache-Control": "no-store" } }) : new Response("Not Found", { status: 404 });
  }
});
console.log(`\nPROTOTYPE: ur og vejr på diasshowet\n${["A", "A2", "C", "C2"].map((v) => `  http://localhost:${port}/?variant=${v}\n`).join("")}`);
