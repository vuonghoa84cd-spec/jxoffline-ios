#!/usr/bin/env node
// Máy chủ HTTP cục bộ phát thư mục ios-paks/ có hỗ trợ Accept-Ranges: bytes (206 Partial Content)
// Dùng để tải 1 lần 5.9 GB dữ liệu game vào iPhone qua Wi-Fi / Tailscale mà không cần up lên mạng.
// Chạy: node tools/ios/serve-paks.mjs [cổng=8102] [thư-mục=ios-paks]
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2]) || 8102;
const DIR = path.resolve(process.argv[3] || path.join(__dirname, "..", "..", "ios-paks"));

const MIME = {
  ".json": "application/json; charset=utf-8",
  ".pak": "application/octet-stream",
};

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    return res.end();
  }
  let p;
  try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { res.writeHead(400); return res.end(); }
  if (p === "/") p = "/manifest.json";
  const file = path.join(DIR, path.normalize(p));
  const rel = path.relative(DIR, file);
  if (rel.startsWith("..") || path.isAbsolute(rel)) { res.writeHead(403); return res.end(); }

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end("404"); }
    const ext = path.extname(file).toLowerCase();
    const baseHeaders = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": ext === ".json" ? "no-cache" : "public, max-age=86400",
    };

    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!m) {
        res.writeHead(416, { "Content-Range": `bytes */${st.size}` });
        return res.end();
      }
      let start = m[1] ? Number(m[1]) : 0;
      let end = m[2] ? Number(m[2]) : st.size - 1;
      if (!m[1] && m[2]) { start = Math.max(0, st.size - Number(m[2])); end = st.size - 1; }
      if (start >= st.size || end >= st.size || start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${st.size}` });
        return res.end();
      }
      res.writeHead(206, {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${st.size}`,
        "Content-Length": end - start + 1,
      });
      if (req.method === "HEAD") return res.end();
      const rs = fs.createReadStream(file, { start, end });
      rs.on("error", () => res.destroy());
      rs.pipe(res);
      return;
    }

    res.writeHead(200, { ...baseHeaders, "Content-Length": st.size });
    if (req.method === "HEAD") return res.end();
    const rs = fs.createReadStream(file);
    rs.on("error", () => res.destroy());
    rs.pipe(res);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[serve-paks] Đang phát thư mục: ${DIR}`);
  console.log(`[serve-paks] Cổng: ${PORT} (hỗ trợ HTTP Range / Resume)`);
  console.log(`[serve-paks] Nhập 1 trong các URL sau vào app iOS:`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family === "IPv4" && !a.internal) {
        console.log(`  http://${a.address}:${PORT}/manifest.json`);
      }
    }
  }
});
