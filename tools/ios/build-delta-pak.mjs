#!/usr/bin/env node
// Build incremental delta JXPK (.pak) containing ONLY new or changed files in assets/
// relative to the 9 base v1 .pak files in ios-paks/.
// Preserves all 9 original .pak files untouched and bumps manifest.json version -> "2".
// Run: node tools/ios/build-delta-pak.mjs [--out ios-paks] [--prefix z_factions3] [--max-mb 950] [--version 2]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(__dirname, "..", "..");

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
  "assets/web/jxchar/jxchar-high7.json",
  "assets/web/map/map.json",
  "assets/web/map/full/index.json",
  "assets/web/npc/npc.json",
  "assets/web/skill/skills.json",
  "assets/web/skill/tip.json",
  "assets/web/sound/sound.json",
  "assets/web/vocong/vocong.json",
]);

function isBundled(rel) {
  return rel.startsWith("assets/data/") || BUNDLED_EXACT.has(rel);
}

function parseArgs(argv) {
  const opts = {
    src: DEFAULT_ROOT,
    out: path.join(DEFAULT_ROOT, "ios-paks"),
    prefix: "z_factions3",
    label: "3 Môn Phái Mới (Vũ Hồn, Tiêu Dao, Dương Môn)",
    maxMb: 950,
    version: "2",
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--src" && argv[i + 1]) opts.src = path.resolve(argv[++i]);
    else if (a === "--out" && argv[i + 1]) opts.out = path.resolve(argv[++i]);
    else if (a === "--prefix" && argv[i + 1]) opts.prefix = argv[++i];
    else if (a === "--label" && argv[i + 1]) opts.label = argv[++i];
    else if (a === "--max-mb" && argv[i + 1]) opts.maxMb = Math.max(1, Number(argv[++i]) || 950);
    else if (a === "--version" && argv[i + 1]) opts.version = String(argv[++i]);
  }
  return opts;
}

function readPakIndex(filePath) {
  const st = fs.statSync(filePath);
  const fd = fs.openSync(filePath, "r");
  try {
    const hdr = Buffer.alloc(16);
    fs.readSync(fd, hdr, 0, 16, 0);
    if (hdr.subarray(0, 4).toString("ascii") !== "JXPK" || hdr.readUInt32LE(4) !== 1) {
      throw new Error(`Invalid JXPK v1 file: ${filePath}`);
    }
    const idxOff = Number(hdr.readBigUInt64LE(8));
    const idxLen = st.size - idxOff;
    const idxBuf = Buffer.alloc(idxLen);
    let pos = 0;
    while (pos < idxLen) {
      const r = fs.readSync(fd, idxBuf, pos, idxLen - pos, idxOff + pos);
      if (r <= 0) break;
      pos += r;
    }
    return JSON.parse(idxBuf.toString("utf8"));
  } finally {
    fs.closeSync(fd);
  }
}

const COPY_BUF = Buffer.allocUnsafe(1024 * 1024);

function writePak(outPath, files) {
  const fd = fs.openSync(outPath, "w");
  const hash = crypto.createHash("sha256");
  try {
    const hdr = Buffer.alloc(16);
    hdr.write("JXPK", 0, "ascii");
    hdr.writeUInt32LE(1, 4);
    hdr.writeBigUInt64LE(0n, 8);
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
    const idxBuf = Buffer.from(JSON.stringify(index), "utf8");
    fs.writeSync(fd, idxBuf, 0, idxBuf.length, offset);
    hdr.writeBigUInt64LE(BigInt(offset), 8);
    fs.writeSync(fd, hdr, 0, 16, 0);
  } finally {
    fs.closeSync(fd);
  }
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
  const manifestPath = path.join(opts.out, "manifest.json");
  if (!fs.existsSync(manifestPath)) throw new Error(`Missing manifest.json at ${manifestPath}`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  // Preserve all base v1 packs (exclude any prior pack starting with opts.prefix)
  const basePacks = (manifest.packs || []).filter((p) => !p.name.startsWith(opts.prefix));
  const baseMap = new Map(); // rel -> size
  let baseBytes = 0, baseFiles = 0;
  for (const bp of basePacks) {
    const full = path.join(opts.out, bp.name);
    if (!fs.existsSync(full)) throw new Error(`Base pack missing: ${full}`);
    const arr = readPakIndex(full);
    for (const [rel, , sz] of arr) baseMap.set(rel, sz);
    baseBytes += bp.size;
    baseFiles += bp.files;
  }
  console.log(`[delta] Indexed ${basePacks.length} base packs (${baseMap.size} unique files).`);

  // Walk assets/ and find all new or size-changed files
  const delta = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile()) {
        const rel = path.relative(opts.src, full).split(path.sep).join("/");
        if (isBundled(rel)) continue;
        const st = fs.statSync(full);
        const oldSz = baseMap.get(rel);
        if (oldSz == null || oldSz !== st.size) {
          delta.push({ rel, full, size: st.size, isNew: oldSz == null });
        }
      }
    }
  };
  walk(path.join(opts.src, "assets"));
  delta.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));

  const newCnt = delta.filter((x) => x.isNew).length;
  const modCnt = delta.length - newCnt;
  const rawSum = delta.reduce((s, x) => s + x.size, 0);
  console.log(`[delta] Found ${delta.length} delta files (new=${newCnt}, changed=${modCnt}), raw=${(rawSum / 1048576).toFixed(1)} MB.`);
  if (!delta.length) {
    console.log("[delta] Nothing new to pack.");
    return;
  }

  // Split into <= maxMb chunks
  const maxBytes = Math.floor(opts.maxMb * 1024 * 1024);
  const parts = [];
  let cur = [], curSize = 0;
  for (const f of delta) {
    if (cur.length && curSize + f.size > maxBytes) {
      parts.push(cur); cur = []; curSize = 0;
    }
    cur.push(f); curSize += f.size;
  }
  if (cur.length) parts.push(cur);

  // Remove any stale old delta files with same prefix
  for (const f of fs.readdirSync(opts.out)) {
    if (f.startsWith(opts.prefix) && f.endsWith(".pak")) {
      fs.unlinkSync(path.join(opts.out, f));
    }
  }

  const newEntries = [];
  let deltaBytes = 0, deltaFiles = 0;
  parts.forEach((p, idx) => {
    const name = parts.length === 1 ? `${opts.prefix}.pak` : `${opts.prefix}_${idx + 1}.pak`;
    const label = parts.length === 1 ? opts.label : `${opts.label} (${idx + 1}/${parts.length})`;
    const outPath = path.join(opts.out, name);
    const t0 = Date.now();
    const res = writePak(outPath, p);
    const sec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`  + ${name.padEnd(20)} | ${(res.size / 1048576).toFixed(1).padStart(7)} MB | ${String(res.files).padStart(5)} files | ${sec}s | sha256:${res.sha256.slice(0, 12)}…`);
    newEntries.push({ name, label, size: res.size, files: res.files, sha256: res.sha256 });
    deltaBytes += res.size;
    deltaFiles += res.files;
  });

  const updated = {
    version: opts.version,
    built: new Date().toISOString(),
    totalBytes: baseBytes + deltaBytes,
    totalFiles: baseFiles + deltaFiles,
    packs: [...basePacks, ...newEntries],
  };
  fs.writeFileSync(manifestPath, JSON.stringify(updated, null, 2) + "\n", "utf8");
  console.log(`[delta] Updated manifest.json -> version "${opts.version}", total=${updated.packs.length} packs, ${(updated.totalBytes / 1048576).toFixed(1)} MB.`);
}

main();
