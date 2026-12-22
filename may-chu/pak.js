// Đọc tài nguyên trực tiếp từ các gói JXPK (.pak) không nén — dùng cho bản iOS (không giải nén 63.000 file lẻ).
// Định dạng JXPK v1:
//   [0..3]              "JXPK" (ASCII)
//   [4..7]              uint32LE version = 1
//   [8..15]             BigUInt64LE indexOffset
//   [16..indexOffset-1] dữ liệu thô nối liền
//   [indexOffset..EOF]  UTF-8 JSON array: [[relPath, offset, size], ...]
// Kích hoạt qua biến môi trường VL_PAK_DIR (thư mục chứa *.pak).
"use strict";
const fs = require("fs");
const path = require("path");

const MAGIC = "JXPK";
const VERSION = 1;
const STREAM_THRESHOLD = 4 * 1024 * 1024;
const CHUNK_SIZE = 512 * 1024;

const index = new Map(); // relPath -> [fdIdx, offset, size]
let fds = []; // [{ fd, name, mtimeMs }]

function normRel(rel) {
  return String(rel || "").replace(/\\/g, "/").replace(/^\/+/, "");
}

function close() {
  for (const item of fds) {
    try { fs.closeSync(item.fd); } catch {}
  }
  fds = [];
  index.clear();
}

function loadOnePak(filePath, pakName) {
  const st = fs.statSync(filePath);
  if (!st.isFile() || st.size < 16) return 0;
  const fd = fs.openSync(filePath, "r");
  try {
    const hdr = Buffer.alloc(16);
    const nHdr = fs.readSync(fd, hdr, 0, 16, 0);
    if (nHdr < 16) throw new Error("Header ngắn");
    const magic = hdr.subarray(0, 4).toString("ascii");
    const ver = hdr.readUInt32LE(4);
    const indexOffset = hdr.readBigUInt64LE(8);
    if (magic !== MAGIC || ver !== VERSION) {
      throw new Error(`Không đúng định dạng JXPK v1 (${magic}, v${ver})`);
    }
    const idxOff = Number(indexOffset);
    const idxLen = st.size - idxOff;
    if (!Number.isSafeInteger(idxOff) || idxOff < 16 || idxLen < 2) {
      throw new Error("indexOffset không hợp lệ");
    }
    const idxBuf = Buffer.alloc(idxLen);
    let pos = 0;
    while (pos < idxLen) {
      const r = fs.readSync(fd, idxBuf, pos, idxLen - pos, idxOff + pos);
      if (r <= 0) throw new Error("Đọc index bị cắt ngang");
      pos += r;
    }
    const arr = JSON.parse(idxBuf.toString("utf8"));
    if (!Array.isArray(arr)) throw new Error("Index không phải mảng");
    const fdIdx = fds.length;
    fds.push({ fd, name: pakName, mtimeMs: st.mtimeMs });
    let count = 0;
    for (const row of arr) {
      if (!Array.isArray(row) || row.length < 3) continue;
      const rel = normRel(row[0]);
      const off = Number(row[1]);
      const sz = Number(row[2]);
      if (!rel || !Number.isSafeInteger(off) || !Number.isSafeInteger(sz) || off < 16 || sz < 0 || off + sz > idxOff) {
        continue;
      }
      index.set(rel, [fdIdx, off, sz]);
      count++;
    }
    return count;
  } catch (e) {
    try { fs.closeSync(fd); } catch {}
    console.error(`[pak] Bỏ qua ${pakName}: ${e.message}`);
    return 0;
  }
}

function reload() {
  close();
  const dir = process.env.VL_PAK_DIR;
  if (!dir) return stats();
  let files;
  try {
    if (!fs.existsSync(dir)) return stats();
    files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".pak")).sort();
  } catch (e) {
    console.error(`[pak] Không đọc được VL_PAK_DIR (${dir}): ${e.message}`);
    return stats();
  }
  for (const name of files) {
    loadOnePak(path.join(dir, name), name);
  }
  if (fds.length > 0) {
    console.log(`[pak] Đã nạp ${fds.length} gói (.pak), tổng ${index.size} tệp.`);
  }
  return stats();
}

function active() {
  return index.size > 0;
}

function stats() {
  return { paks: fds.length, files: index.size };
}

function has(rel) {
  return index.has(normRel(rel));
}

function stat(rel) {
  const e = index.get(normRel(rel));
  if (!e) return null;
  const f = fds[e[0]];
  return f ? { size: e[2], mtimeMs: f.mtimeMs } : null;
}

function readRangeInto(fd, buf, bufOff, len, filePos, cb) {
  if (len <= 0) return cb(null, buf);
  fs.read(fd, buf, bufOff, len, filePos, (err, bytesRead) => {
    if (err) return cb(err);
    if (bytesRead <= 0) return cb(new Error("EOF bất ngờ khi đọc .pak"));
    if (bytesRead < len) return readRangeInto(fd, buf, bufOff + bytesRead, len - bytesRead, filePos + bytesRead, cb);
    cb(null, buf);
  });
}

function readBuffer(rel, cb) {
  const e = index.get(normRel(rel));
  const f = e && fds[e[0]];
  if (!e || !f) return cb(new Error("Không tìm thấy trong .pak: " + rel));
  const off = e[1], sz = e[2];
  if (sz === 0) return cb(null, Buffer.alloc(0));
  const buf = Buffer.allocUnsafe(sz);
  readRangeInto(f.fd, buf, 0, sz, off, cb);
}

function pipeTo(rel, res, isHead) {
  const e = index.get(normRel(rel));
  const f = e && fds[e[0]];
  if (!e || !f) {
    if (!res.headersSent && !res.destroyed) { res.writeHead(404); res.end("404"); }
    return;
  }
  const off = e[1], sz = e[2];
  if (isHead || sz === 0) {
    res.end();
    return;
  }
  if (sz <= STREAM_THRESHOLD) {
    readBuffer(rel, (err, buf) => {
      if (res.destroyed) return;
      if (err) {
        try { if (!res.headersSent) res.writeHead(500); res.end(); } catch {}
        return;
      }
      try { res.end(buf); } catch {}
    });
    return;
  }
  // Streaming theo từng khối 512 KB bằng pread (offset rõ ràng, an toàn đọc đồng thời)
  let pos = 0;
  let stopped = false;
  const onClose = () => { stopped = true; };
  res.once("close", onClose);
  const pump = () => {
    if (stopped || res.destroyed) return;
    if (pos >= sz) {
      res.removeListener("close", onClose);
      try { res.end(); } catch {}
      return;
    }
    const len = Math.min(CHUNK_SIZE, sz - pos);
    const buf = Buffer.allocUnsafe(len);
    readRangeInto(f.fd, buf, 0, len, off + pos, (err) => {
      if (stopped || res.destroyed) return;
      if (err) {
        res.removeListener("close", onClose);
        try { res.destroy(err); } catch {}
        return;
      }
      pos += len;
      let ok = true;
      try { ok = res.write(buf); } catch { stopped = true; return; }
      if (pos >= sz) {
        res.removeListener("close", onClose);
        try { res.end(); } catch {}
      } else if (ok) {
        setImmediate(pump);
      } else {
        res.once("drain", pump);
      }
    });
  };
  pump();
}

function listDir(prefix) {
  let p = normRel(prefix);
  if (p && !p.endsWith("/")) p += "/";
  const out = [];
  for (const rel of index.keys()) {
    if (!rel.startsWith(p)) continue;
    const rest = rel.slice(p.length);
    if (!rest || rest.includes("/")) continue;
    out.push(rest);
  }
  out.sort();
  return out;
}

function* entries() {
  for (const [rel, e] of index.entries()) {
    const f = fds[e[0]];
    if (!f) continue;
    yield [rel, { size: e[2], mtimeMs: f.mtimeMs }];
  }
}

reload();

module.exports = { reload, active, stats, has, stat, readBuffer, pipeTo, listDir, entries, close };
