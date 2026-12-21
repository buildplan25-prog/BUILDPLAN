// Optional local preview. Run: node serve.js
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const files = new Set([
  "index.html", "calendar.html", "timer.html", "habits.html", "routine.html",
  "profile.html", "style.css", "script.js", "library.js", "manifest.json",
  "service-worker.js", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable.png", "studio-background.svg"
]);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png"
};
const port = Number(process.env.PORT) || 8080;
http.createServer((req, res) => {
  const name = new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
  if (!files.has(name)) { res.writeHead(404); res.end("Not found"); return; }
  fs.readFile(path.join(__dirname, name), (error, data) => {
    if (error) { res.writeHead(500); res.end("Preview unavailable"); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(name)] });
    res.end(data);
  });
}).listen(port, "127.0.0.1", () => {
  console.log("BUILDPLAN is ready at http://localhost:" + port);
});
