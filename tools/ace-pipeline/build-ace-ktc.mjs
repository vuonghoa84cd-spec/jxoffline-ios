// Port Kỳ Trân Các bản PC ACEV5 (s3relay/relaysetting/syncfiles/settings/shop/type.txt + buysell.txt + goods.txt)
// sang assets/data/ky-tran-cac.json:
// - Trộn PC "Vật Phẩm" (184) vào tab "Vật Phẩm" cũ; trùng tên ưu tiên lấy theo KTC PC
// - Trộn PC "Thạch" (186) vào tab "Bảo Thạch" cũ; trùng tên ưu tiên lấy theo KTC PC
// - Thêm tab PC "Thuốc" (185) bên cạnh các gian hàng cũ
// - Chạy lại nhiều lần không nhân đôi (dùng cờ pc: 1 trên tab/item PC)
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const ROOT = "D:/PROJECT/JXOFFLINE";
const TGZ = "D:/PROJECT/ACE_WEB/Jxser_ACEV5.tgz";
const KTC_PATH = path.join(ROOT, "assets/data/ky-tran-cac.json");
const ACE_ITEMS_PATH = path.join(ROOT, "assets/data/ace-items.json");

const readTgz = (p) => tcvn3BufToUtf8(execFileSync("tar", ["-xzOf", TGZ, p]));
const normName = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

const typeTxt = readTgz("./jxser/gateway/s3relay/relaysetting/syncfiles/settings/shop/type.txt");
const bsLines = readTgz("./jxser/gateway/s3relay/relaysetting/syncfiles/settings/buysell.txt").split(/\r?\n/);
const gdLines = readTgz("./jxser/gateway/s3relay/relaysetting/syncfiles/settings/goods.txt").split(/\r?\n/);

const aceItems = JSON.parse(fs.readFileSync(ACE_ITEMS_PATH, "utf8")).items || {};
const ktc = JSON.parse(fs.readFileSync(KTC_PATH, "utf8"));
const ktcItems = ktc.items || {};

const nameOfKey = (k) => normName((aceItems[k] && aceItems[k].n) || (ktcItems[k] && ktcItems[k].n) || "");

// Parse goods.txt (1-based line index = GoodsID)
const goods = new Map();
for (let i = 1; i < gdLines.length; i++) {
  if (!gdLines[i].trim()) continue;
  const c = gdLines[i].split("\t");
  goods.set(i, {
    id: i,
    g: +c[0] | 0,
    d: +c[1] | 0,
    p: +c[2] | 0,
    xu: +c[7] || +c[11] || 0,
  });
}

function keyOfGood(it) {
  if (it.g === 6) return `ace:ms:${it.p}`;
  if (it.g === 4) return `ace:qk:${it.d}`;
  if (it.g === 0 && it.d === 11) return `ace:mk:${it.p + 1}`;
  if (it.g === 16) return `ace:ge:${it.d}`;
  return null;
}

// Quy tắc trộn gian hàng PC vào gian hàng web cũ
const MERGE_TARGET = {
  "Vật Phẩm": "Vật Phẩm",
  "Thạch": "Bảo Thạch",
};

// Giữ nguyên các tab cũ (bỏ các tab/item đã gắn pc: 1 từ lần chạy trước để idempotent)
const tabs = (ktc.the || [])
  .filter((t) => !t.pc)
  .map((t) => ({
    ...t,
    hang: (t.hang || []).filter((o) => !o.pc),
  }));

const tabByName = new Map(tabs.map((t) => [t.n, t]));

const typeRows = typeTxt.split(/\r?\n/).slice(1).filter((l) => l.trim());
for (const line of typeRows) {
  const [rawName, rawSellId] = line.split("\t");
  const pcName = (rawName || "").trim();
  const sellId = +rawSellId | 0;
  if (!pcName || !sellId || !bsLines[sellId]) continue;

  const ids = bsLines[sellId].split("\t").map((s) => +s.trim()).filter((n) => n > 0);
  const pcHang = [];
  const seen = new Set();
  for (const gid of ids) {
    const g = goods.get(gid);
    if (!g || g.xu <= 0) continue;
    const k = keyOfGood(g);
    if (!k || !aceItems[k] || seen.has(k)) continue;
    seen.add(k);
    pcHang.push({ k, gia: g.xu, pc: 1 });
  }
  if (!pcHang.length) continue;

  const targetName = MERGE_TARGET[pcName];
  const targetTab = targetName && tabByName.get(targetName);
  if (targetTab) {
    // Trùng tên với món cũ -> ưu tiên lấy theo KTC PC (thay tại chỗ); món mới -> nối thêm
    for (const pcItem of pcHang) {
      const pcN = nameOfKey(pcItem.k);
      const dupIdx = targetTab.hang.findIndex((o) => o.k && (o.k === pcItem.k || (pcN && nameOfKey(o.k) === pcN)));
      if (dupIdx >= 0) {
        targetTab.hang[dupIdx] = pcItem;
      } else {
        targetTab.hang.push(pcItem);
      }
    }
  } else {
    tabs.push({ n: pcName, sell: sellId, pc: 1, hang: pcHang });
  }
}

ktc.the = tabs;
fs.writeFileSync(KTC_PATH, JSON.stringify(ktc, null, 2), "utf8");

console.log(`Merged PC KTC into ${KTC_PATH}:`);
for (const t of tabs) {
  const realCount = t.hang.filter((o) => o.k).length;
  const pcCount = t.hang.filter((o) => o.pc).length;
  console.log(`  - ${t.n}: ${realCount} món (PC: ${pcCount})`);
}
