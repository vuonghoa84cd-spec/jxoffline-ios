// Hào quang vũ khí cho 8 bộ Phong Vân XOYO chưa có hiệu ứng (anh Khoai 13/12). XOYO gốc chỉ có hào quang cho Bạch Hổ / Xích Lân
// (+ Nguyệt Khuyết / Nhật Diệu); các bộ còn lại mượn hiệu ứng phát sáng cùng LOẠI vũ khí của Node (mã 45–62, cùng file ma_rf/fm_rf_00x
// với dòng "发光1/2" của XOYO) và nhuộm màu riêng theo bộ. Ghi bảng haoQuang {sex:{xh:[mãNode, màu]}} vào jxchar-xoyo.json.
// node tools/xoyo-pipeline/hao_quang_pv.js <fxmap.txt>
const fs = require("fs");
const B = __dirname + "/../../";
const lb = require(B + "assets/data/lenh-bai-bo.json"), h = require(B + "assets/data/hinh-xoyo-hk.json").items, I = require(B + "assets/data/ace-items.json").items;
const P = B + "assets/web/jxchar/jxchar-xoyo.json", px = JSON.parse(fs.readFileSync(P, "utf8"));
const ten = { m: {}, f: {} };
for (const l of fs.readFileSync(process.argv[2], "utf8").split("\n")) { const p = l.split(" "); if (p.length > 3 && /^\d+$/.test(p[1])) ten[p[0] === "男" ? "m" : "f"][+p[1]] = p[2]; }
const MAU = { "Thanh Câu": 0x00ffa0, "Vân Lộc": 0x0080ff, "Thương Lang": 0x0080ff, "Huyền Viên": 0x8000ff, "Tử Mãng": null, "Kim Ô": null, "Minh Phượng": 0xff4000, "Đằng Long": 0xffc020 };
const HE = { 金: 0xffc020, 水: 0x0080ff, 木: 0x00ff00, 火: 0xff0000, 土: 0xc08040 };
const loai = (n) => /飞刀|袖箭|飞镖|空手|寒铁/.test(n) ? 0 : /缠手/.test(n) ? 45 : /棍|杖/.test(n) ? 49 : /枪/.test(n) ? 51 : /双刀|鸳鸯刀/.test(n) ? 62 : /火刀/.test(n) ? 56
  : /双剑/.test(n) ? 58 : /雷剑/.test(n) ? 60 : /刀|血刃/.test(n) ? 53 : /剑/.test(n) ? 58 : /锤/.test(n) ? 61 : 0;
const out = { m: {}, f: {} }, log = [];
for (const [bo, mau] of Object.entries(MAU)) {
  const ids = new Set(lb[bo].filter((k) => I[k] && I[k].g === "weapon" && h[k]).map((k) => h[k]));
  for (const xh of ids) for (const sx of ["m", "f"]) {
    if (px.sex[sx].rows.rweaponFx[xh] || out[sx][xh]) continue; // đã có hào quang gốc XOYO / đã gán
    const n = ten[sx][xh - 5000] || "", t = loai(n);
    if (!t || !px.sex[sx].rows.rweapon[xh]) continue;
    const c = mau != null ? mau : (HE[(n.match(/\(([金水木火土])系\)/) || [])[1]] ?? 0xffc020);
    out[sx][xh] = [t, c]; log.push(`${bo} ${sx} ${xh} ${n} -> ${t} #${c.toString(16)}`);
  }
}
px.haoQuang = out;
fs.writeFileSync(P, JSON.stringify(px));
console.log(log.join("\n")); console.log("m", Object.keys(out.m).length, "f", Object.keys(out.f).length);
