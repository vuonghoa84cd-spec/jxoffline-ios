#!/usr/bin/env node
// Đóng gói assets/ -> các gói JXPK (.pak) không nén + manifest.json cho bản iOS.
// Mỗi gói <= --max-mb (mặc định 950 MB, an toàn giới hạn 2 GB của GitHub Releases và dễ tải tiếp/resume trên iPhone).
// Không nén lại PNG/JPG/OGG vì đã nén sẵn — app iOS đọc thẳng từ .pak qua pread (không giải nén 63k file).
// Chạy: node tools/ios/build-paks.mjs [--out ios-paks] [--max-mb 950] [--src <root>]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(__dirname, "..", "..");

function parseArgs(argv) {
  const opts = { src: DEFAULT_ROOT, out: path.join(DEFAULT_ROOT, "ios-paks"), maxMb: 950 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--src" && argv[i + 1]) opts.src = path.resolve(argv[++i]);
    else if (a === "--out" && argv[i + 1]) opts.out = path.resolve(argv[++i]);
    else if (a === "--max-mb" && argv[i + 1]) opts.maxMb = Math.max(1, Number(argv[++i]) || 950);
  }
  return opts;
}

// Tập tệp lõi đã đóng sẵn trong .ipa (~25 MB) — không đưa trùng vào .pak
const BUNDLED_EXACT = new Set([
  "assets/server.json",
  "assets/manifest.json",
  "assets/favicon.ico",
  "assets/icon-180.png",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/web/item/items.json",
  "assets/web/jxchar/jxchar.json",
  "assets/web/jxchar/jxchar-xoyo.json",
  "assets/web/jxchar/jxchar-3factions.json",
  "assets/web/map/map.json",
  "assets/web/map/full/index.json",
  "assets/web/npc/npc.json",
  "assets/web/skill/skills.json",
  "assets/web/skill/tip.json",
  "assets/web/sound/sound.json",
  "assets/web/vocong/vocong.json",
]);

function isBundled(rel) {
  if (rel.startsWith("assets/data/")) return true;
  if (BUNDLED_EXACT.has(rel)) return true;
  return false;
}

function classify(rel) {
  if (rel.startsWith("assets/web/jxchar/")) return { group: "jxchar", label: "Ngoại hình nhân vật" };
  if (rel.startsWith("assets/web/map/")) return { group: "map", label: "Bản đồ thế giới" };
  if (rel.startsWith("assets/web/npc/")) return { group: "npc", label: "NPC & Quái vật" };
  return { group: "core", label: "Giao diện, Võ công & Âm thanh" };
}

function walkAssets(rootDir) {
  const assetsDir = path.join(rootDir, "assets");
  const out = [];
  if (!fs.existsSync(assetsDir)) throw new Error(`Không tìm thấy thư mục assets tại: ${assetsDir}`);
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile()) {
        const rel = path.relative(rootDir, full).split(path.sep).join("/");
        if (isBundled(rel)) continue;
        const st = fs.statSync(full);
        out.push({ rel, full, size: st.size });
      }
    }
  };
  walk(assetsDir);
  out.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
  return out;
}

function splitBuckets(files, maxBytes) {
  const groups = new Map(); // group -> { label, files: [] }
  for (const f of files) {
    const { group, label } = classify(f.rel);
    if (!groups.has(group)) groups.set(group, { label, files: [] });
    groups.get(group).files.push(f);
  }
  const order = ["core", "map", "npc", "jxchar"];
  const buckets = [];
  for (const g of order) {
    const info = groups.get(g);
    if (!info || !info.files.length) continue;
    const parts = [];
    let cur = [];
    let curSize = 0;
    for (const f of info.files) {
      if (cur.length > 0 && curSize + f.size > maxBytes) {
        parts.push(cur);
        cur = [];
        curSize = 0;
      }
      cur.push(f);
      curSize += f.size;
    }
    if (cur.length) parts.push(cur);
    parts.forEach((p, idx) => {
      const name = parts.length === 1 ? `${g}.pak` : `${g}_${idx + 1}.pak`;
      const label = parts.length === 1 ? info.label : `${info.label} (${idx + 1}/${parts.length})`;
      buckets.push({ name, label, files: p });
    });
  }
  return buckets;
}

const COPY_BUF = Buffer.allocUnsafe(1024 * 1024);

function writePak(outPath, files) {
  const fd = fs.openSync(outPath, "w");
  const hash = crypto.createHash("sha256");
  try {
    const hdr = Buffer.alloc(16);
    hdr.write("JXPK", 0, "ascii");
    hdr.writeUInt32LE(1, 4);
    hdr.writeBigUInt64LE(0n, 8); // tạm ghi 0, vá lại sau khi biết indexOffset
    fs.writeSync(fd, hdr, 0, 16, 0);

    let offset = 16;
    const index = [];
    for (const f of files) {
      const inFd = fs.openSync(f.full, "r");
      let written = 0;
      try {
        while (true) {
          const n = fs.readSync(inFd, COPY_BUF, 0, COPY_BUF.length, null);
          if (n <= 0) break;
          fs.writeSync(fd, COPY_BUF, 0, n, offset + written);
          written += n;
        }
      } finally {
        fs.closeSync(inFd);
      }
      index.push([f.rel, offset, written]);
      offset += written;
    }

    const indexOffset = BigInt(offset);
    const idxBuf = Buffer.from(JSON.stringify(index), "utf8");
    fs.writeSync(fd, idxBuf, 0, idxBuf.length, offset);

    // Cập nhật indexOffset thật vào header
    hdr.writeBigUInt64LE(indexOffset, 8);
    fs.writeSync(fd, hdr, 0, 16, 0);
  } finally {
    fs.closeSync(fd);
  }

  // Tính SHA-256 trên toàn bộ file .pak hoàn chỉnh (streaming)
  const rfd = fs.openSync(outPath, "r");
  let totalSize = 0;
  try {
    while (true) {
      const n = fs.readSync(rfd, COPY_BUF, 0, COPY_BUF.length, null);
      if (n <= 0) break;
      hash.update(COPY_BUF.subarray(0, n));
      totalSize += n;
    }
  } finally {
    fs.closeSync(rfd);
  }
  return { size: totalSize, sha256: hash.digest("hex"), files: files.length };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const maxBytes = Math.floor(opts.maxMb * 1024 * 1024);
  console.log(`[build-paks] Nguồn: ${opts.src}`);
  console.log(`[build-paks] Đích:  ${opts.out} (giới hạn ${opts.maxMb} MB / gói)`);
  fs.mkdirSync(opts.out, { recursive: true });

  const allFiles = walkAssets(opts.src);
  console.log(`[build-paks] Quét xong ${allFiles.length} tệp cần đóng gói (đã bỏ qua lõi có sẵn trong IPA).`);
  const buckets = splitBuckets(allFiles, maxBytes);

  const packs = [];
  let totalBytes = 0;
  let totalFiles = 0;
  for (const b of buckets) {
    const outPath = path.join(opts.out, b.name);
    const t0 = Date.now();
    const res = writePak(outPath, b.files);
    const sec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`  + ${b.name.padEnd(14)} | ${(res.size / 1048576).toFixed(1).padStart(7)} MB | ${String(res.files).padStart(5)} tệp | ${sec}s | sha256:${res.sha256.slice(0, 12)}…`);
    packs.push({ name: b.name, label: b.label, size: res.size, files: res.files, sha256: res.sha256 });
    totalBytes += res.size;
    totalFiles += res.files;
  }

  const manifest = {
    version: "1",
    built: new Date().toISOString(),
    totalBytes,
    totalFiles,
    packs,
  };
  const mPath = path.join(opts.out, "manifest.json");
  fs.writeFileSync(mPath, JSON.stringify(manifest, null, 2), "utf8");
  console.log(`[build-paks] HOÀN TẤT: ${packs.length} gói · ${(totalBytes / 1048576).toFixed(1)} MB · ${totalFiles} tệp -> ${mPath}`);
}

main();
