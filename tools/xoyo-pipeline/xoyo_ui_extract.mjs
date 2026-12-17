// Extract & convert XOYO UI SPR assets from unpak XOYO.rar -> assets/web/ui/xoyo/*.png + index.json
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";

const RAR = "D:\\4. GAMES\\VLTKOFFLINE\\XOYO\\unpak XOYO.rar";
const SEVEN_ZIP = "C:\\Program Files\\7-Zip\\7z.exe";
const OUT_DIR = "D:\\PROJECT\\JXOFFLINE\\assets\\web\\ui\\xoyo";
const INDEX_PATH = path.join(OUT_DIR, "index.json");

const NEEDED = [
  // smelt_2026
  "\\spr\\ui4\\主界面\\新熔炼界面\\可用纹钢底.spr",
  "\\spr\\ui4\\主界面\\新熔炼界面\\已熔炼列表底框.spr",
  "\\spr\\ui4\\主界面\\新熔炼界面\\已熔炼纹钢底.spr",
  "\\spr\\ui4\\主界面\\新熔炼界面\\提炼底框.spr",
  "\\spr\\ui4\\主界面\\新熔炼界面\\提炼材料底.spr",
  "\\spr\\ui4\\主界面\\新熔炼界面\\放入装备文字底.spr",
  "\\spr\\ui4\\主界面\\新熔炼界面\\熔炼底框.spr",
  "\\spr\\ui4\\主界面\\新熔炼界面\\熔炼底版.spr",
  "\\spr\\ui4\\主界面\\新熔炼界面\\熔炼材料底.spr",
  "\\spr\\ui4\\主界面\\新熔炼界面\\纹钢列表框.spr",
  "\\spr\\ui4\\主界面\\秘籍战技\\道具框.spr",
  "\\spr\\ui4\\主界面\\侠峰论剑\\活动介绍按钮.spr",
  "\\spr\\ui4\\主界面\\坐骑界面\\勾选框_0.spr",
  "\\spr\\item\\questkey\\obj_item_cards.spr",
  // fantasygoldequip_2026
  "\\spr\\ui4\\主界面\\修行\\奖励格.spr",
  "\\spr\\ui4\\主界面\\新商店\\减号按钮.spr",
  "\\spr\\ui4\\主界面\\新商店\\加号按钮.spr",
  "\\spr\\ui4\\主界面\\新服礼包\\绑定标识.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\属性底版.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\属性拖动条底.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\属性标题栏.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\强化前属性栏.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\强化后属性栏.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\打造区底框-短.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\打造区底框-长.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\打造底图-长.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\数字框.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\消耗材料底框-短.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\消耗材料底框-长.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\玄金列表底框.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\玄金底.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\玄金装备底版.spr",
  "\\spr\\ui4\\主界面\\玄金装备\\装备名称栏.spr",
  "\\spr\\item\\christmas\\high_blue.spr",
  // herotower
  "\\spr\\ui4\\主界面\\角色信息资源\\江湖评价.spr",
  "\\spr\\ui4\\主界面\\任务指南资源\\任务追踪底板.spr",
  "\\spr\\ui4\\主界面\\levelupaward\\nextlevelawardbtn.spr",
  // zhenfa / fiveserieszone
  "\\spr\\ui3\\zhenfa\\manage.spr",
  "\\spr\\ui3\\zhenfa\\btn.spr",
  "\\spr\\ui3\\zhenfa\\btnpage.spr",
  "\\spr\\ui3\\zhenfa\\btn_jiezhen.spr",
  "\\spr\\ui3\\组队\\关闭.spr",
  "\\spr\\ui3\\五行阵\\参加副本按钮.spr",
  "\\spr\\ui3\\qianchonglou\\frame.spr",
];

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 6 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function decodeSprSheet(buf) {
  if (buf.toString("ascii", 0, 4) !== "SPR\0") {
    throw new Error("Invalid SPR header: " + buf.toString("ascii", 0, 4));
  }
  const wAll = buf.readUInt16LE(4);
  const hAll = buf.readUInt16LE(6);
  const cx = buf.readInt16LE(8);
  const cy = buf.readInt16LE(10);
  const frames = buf.readUInt16LE(12);
  const colors = buf.readUInt16LE(14);
  const interval = buf.readUInt16LE(18) || 1;
  if (wAll <= 0 || hAll <= 0 || frames <= 0) {
    throw new Error(`Invalid SPR dims ${wAll}x${hAll} frames=${frames}`);
  }
  const pal = 32;
  const tab = 32 + colors * 3;
  const data0 = tab + frames * 8;
  const sheetW = wAll * frames;
  const rgba = new Uint8Array(sheetW * hAll * 4);

  for (let f = 0; f < frames; f++) {
    const off = data0 + buf.readUInt32LE(tab + f * 8);
    const len = buf.readUInt32LE(tab + f * 8 + 4);
    if (len === 0) continue;
    const end = Math.min(buf.length, off + len);
    const fw = buf.readUInt16LE(off);
    const fh = buf.readUInt16LE(off + 2);
    const ox = buf.readInt16LE(off + 4);
    const oy = buf.readInt16LE(off + 6);
    let p = off + 8;
    let x = 0;
    let y = 0;
    while (y < fh && p < end) {
      const n = buf[p++];
      const a = buf[p++];
      for (let k = 0; k < n; k++) {
        if (a !== 0) {
          const c = buf[p++];
          const px = ox + x;
          const py = oy + y;
          if (px >= 0 && px < wAll && py >= 0 && py < hAll) {
            const q = (py * sheetW + f * wAll + px) * 4;
            const s = pal + c * 3;
            rgba[q] = buf[s];
            rgba[q + 1] = buf[s + 1];
            rgba[q + 2] = buf[s + 2];
            rgba[q + 3] = a;
          }
        }
        x++;
        if (x >= fw) {
          x = 0;
          y++;
        }
      }
    }
  }
  return { wAll, hAll, cx, cy, frames, interval, sheetW, rgba };
}

const index = fs.existsSync(INDEX_PATH) ? JSON.parse(fs.readFileSync(INDEX_PATH, "utf8")) : {};
const toExtractKeys = [];
for (const k of NEEDED) {
  const kl = k.toLowerCase();
  const ent = index[kl];
  if (ent && fs.existsSync(path.join(OUT_DIR, ent[0] + ".png"))) {
    continue;
  }
  toExtractKeys.push(kl);
}

console.log(`Total needed: ${NEEDED.length}, to extract: ${toExtractKeys.length}`);
if (toExtractKeys.length === 0) {
  console.log("All assets already present.");
  process.exit(0);
}

const listStdout = execFileSync(
  SEVEN_ZIP,
  [
    "l",
    "-ba",
    "-sccUTF-8",
    RAR,
    "unpak XOYO\\spr\\Ui4\\*",
    "unpak XOYO\\spr\\Ui3\\*",
    "unpak XOYO\\spr\\item\\questkey\\*",
    "unpak XOYO\\spr\\item\\christmas\\*",
  ],
  { maxBuffer: 64 * 1024 * 1024 }
);

const dec = new TextDecoder("gb18030");
const avail = new Map();
for (const line of listStdout.toString("utf8").split(/\r?\n/)) {
  if (line.length <= 53 || line[20] === "D") continue;
  const raw = line.slice(53).trimEnd();
  let decoded = raw;
  try {
    decoded = dec.decode(Buffer.from(raw, "latin1"));
  } catch {}
  if (!decoded.toLowerCase().startsWith("unpak xoyo")) continue;
  const key = decoded.slice("unpak XOYO".length).replace(/\//g, "\\").toLowerCase();
  avail.set(key, raw);
}

const rawToKey = new Map();
const rawList = [];
const missing = [];
for (const k of toExtractKeys) {
  const raw = avail.get(k);
  if (!raw) {
    missing.push(k);
  } else {
    rawToKey.set(raw, k);
    rawList.push(raw);
  }
}

if (missing.length) {
  console.error("Missing in archive:", missing);
  process.exit(1);
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "xoyo_spr_"));
const listFile = path.join(tmpDir, "list.txt");
fs.writeFileSync(listFile, rawList.join("\n"), "utf8");

try {
  execFileSync(SEVEN_ZIP, ["x", "-scsUTF-8", "-y", `-o${tmpDir}`, RAR, `@${listFile}`], {
    stdio: "inherit",
  });

  let okCount = 0;
  for (const [raw, key] of rawToKey.entries()) {
    const extracted = path.join(tmpDir, raw);
    if (!fs.existsSync(extracted)) {
      throw new Error(`Extracted file missing: ${extracted} (for ${key})`);
    }
    const buf = fs.readFileSync(extracted);
    const sheet = decodeSprSheet(buf);
    const nm = crypto.createHash("md5").update(key, "utf8").digest("hex").slice(0, 10);
    const outPng = path.join(OUT_DIR, `${nm}.png`);
    fs.writeFileSync(outPng, encodePng(sheet.sheetW, sheet.hAll, sheet.rgba));
    index[key] = [nm, sheet.wAll, sheet.hAll, sheet.frames, sheet.cx, sheet.cy, sheet.interval];
    okCount++;
    console.log(`OK [${okCount}/${rawToKey.size}] ${key} -> ${nm}.png (${sheet.wAll}x${sheet.hAll}, f=${sheet.frames})`);
  }

  fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 0), "utf8");
  console.log(`Updated index.json: ${Object.keys(index).length} entries total.`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
