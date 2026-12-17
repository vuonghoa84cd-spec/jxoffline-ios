// Phi Phong nâng sao + Khảm Tinh Thần Thạch + Thiên Cang Phù — khung XOYO (anh Khoai 14/12)
// Nguồn bố cục: Ui/ui3_1024/mantle/mantle_enpower.ini (656×412, 面具升级底版.spr + 披风重铸底图.spr + 放入面具底框.spr + 消耗材料底框.spr),
// 镶嵌星辰石底版/底图 + 镶嵌孔.spr, tiangangfu/tiangangfu_operator.ini (小外框.spr 124×325). Máy chủ: may-chu/phi-phong-p5.js { hd: "pp", ui: 1 }.
import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";
import { XoyoUi as X, esc } from "./xoyoui.js";

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const GIA_TRI = (arr, lv) => (lv > 0 ? arr[Math.min(arr.length, lv) - 1] | 0 : 0);
const fmt = (s, v) => String(s || "").replace("%d", v).replace("%%", "%");

const NEN = "\\spr\\ui4\\主界面\\面具界面\\面具升级底版.spr";
const NEN_PP = "\\spr\\ui4\\主界面\\披风\\披风聚星\\披风重铸底图.spr";
const MUI_TEN = "\\spr\\ui4\\主界面\\披风\\披风聚星\\箭头.spr";
const KHUNG_TB = "\\spr\\ui4\\主界面\\面具界面\\放入面具底框.spr";
const O_TB = "\\spr\\ui4\\主界面\\面具界面\\面具框.spr";
const KHUNG_NL = "\\spr\\ui4\\主界面\\面具界面\\消耗材料底框.spr";
const O_NL = "\\spr\\ui4\\主界面\\面具界面\\材料框.spr";
const KHUNG_PHAI = "\\spr\\ui4\\主界面\\秘籍战技\\秘籍右边信息框.spr";
const KHAM_NEN = "\\spr\\ui4\\主界面\\披风\\星辰石镶嵌\\镶嵌星辰石底图.spr";
const LO_SPR = "\\spr\\ui3\\挂件\\spr\\镶嵌孔.spr";
const TGF_NEN = "\\spr\\ui4\\主界面\\拍卖行\\小外框.spr";
const DONG = "\\spr\\ui4\\common\\关闭.spr";
const TAB = "\\spr\\ui4\\common\\分页.spr";
const NUT2 = "\\spr\\ui4\\common\\大按钮二字.spr";
const NUT4_NHO = "\\spr\\ui4\\common\\小按钮四字.spr";

export const PhiPhong = {
  A: null, el: null, w: null, d: null, the: 0, nVien: 1, selLo: 0, tgfMode: 0, hoi: null,
  _dom() {
    if (this.el) return;
    this.el = X.khung("pp-modal", 656, 412, 952);
    this.w = this.el.firstChild;
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.dong();
      const b = e.target.closest("[data-act]");
      if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.hoi ? (this.hoi = null, this.ve()) : this.dong();
      if (a === "the") { this.the = +n; this.hoi = null; return this.ve(); }
      if (a === "nvien") { this.nVien = Math.max(1, +n || 1); return this.ve(); }
      if (a === "lo") { this.selLo = +n; return this.ve(); }
      if (a === "tgfMode") { this.tgfMode = +n; return this.ve(); }
      if (a === "huy") { this.hoi = null; return this.ve(); }
      if (a === "ok") { const q = this.hoi; this.hoi = null; if (q) return this.goi(q.b); return; }
      if (a === "sao") return this.goi({ viec: "sao", n: this.nVien });
      if (a === "dp") return this.goi({ viec: "dp" });
      if (a === "vc") return this.hoiVc();
      if (a === "dp2") return this.hoiDp2();
      if (a === "kham") return this.bamKham(+n);
      if (a === "chuLinh") return this.goi({ viec: "chuLinh", n });
      if (a === "hoaLinh") return this.goi({ viec: "hoaLinh", n: +n });
      if (a === "thang") return this.goi({ viec: "thang", n });
      if (a === "hoan") return this.goi({ viec: "hoan", n: +n });
      if (a === "tan") return this.goi({ viec: "tan", n });
      if (a === "mua") return this.goi({ viec: "mua", n: +n });
    });
  },
  dong() { this.hoi = null; if (this.el) this.el.classList.remove("on"); },
  async mo(A, d) {
    this.A = A;
    await X.tai().catch(() => null);
    this._dom();
    if (d) this.d = d;
    this.hoi = null;
    this.el.classList.add("on");
    this.el._co();
    this.ve();
  },
  async goi(b) {
    const A = this.A, h = A && A.hero();
    if (!h) return;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "pp", ui: 1, ...b });
      A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.msg) A.P.hud.msg(String(j.msg));
      if (j.pp) this.d = j.pp;
      this.ve();
    } catch (e) {
      if (e.ma !== "het-phien") A.P.hud.msg(e.message);
    }
  },
  hoiVc() {
    const dp = this.d && this.d.dpInfo;
    if (!dp) return;
    this.hoi = {
      tde: "Đột phá cao cấp",
      b: { viec: "vc" },
      txt: `Nâng cấp lên <span style="color:#ffd54a">${esc(dp.raTen)}</span> (100% thành công).<br><br>Tiêu hao: ${dp.costCan} ${esc(dp.costTen)} + ${so(dp.tien)} lượng.<br>Tăng cấp xong không thể quay lại.`,
    };
    this.ve();
  },
  hoiDp2() {
    const dp = this.d && this.d.dpInfo;
    if (!dp) return;
    this.hoi = {
      tde: "Đột phá Huyền Kim Vô Cực",
      b: { viec: "dp2" },
      txt: `Mở lỗ khảm thứ ${dp.loMoi} (10 sao) → <span style="color:#ffd54a">${esc(dp.raTen)}</span>.<br><br>Tiêu hao: ${dp.costCan} Bách Luyện / Đại Tinh Ngọc + ${so(dp.tien)} lượng.`,
    };
    this.ve();
  },
  bamKham(daId) {
    const it = this.d && this.d.it, lo = it && it.lo && it.lo[this.selLo];
    if (!lo) return;
    if (lo.da > 0) {
      const s = (this.d.daKho || []).find((x) => x.id === daId);
      this.hoi = {
        tde: "Khảm đè Tinh Thần Thạch",
        b: { viec: "kham", n: `${this.selLo}:${daId}` },
        txt: `Lỗ ${this.selLo + 1} đang khảm <span style="color:#ffd54a">${esc(lo.daTen)}</span>.<br><br>Khảm đè <span style="color:#7ee07e">${esc(s ? s.ten : "")}</span> sẽ làm mất đá cũ. Tiếp tục?`,
      };
      return this.ve();
    }
    return this.goi({ viec: "kham", n: `${this.selLo}:${daId}` });
  },
  ve() {
    const d = this.d;
    if (!d || !this.w) return;
    const THE = ["Tăng sao", "Khảm đá", "Thiên Cang", "Kho · Xu"];
    let h = X.im(NEN, 0, 0)
      + X.t(180, 6, 296, 20, "Phi Phong · Thiên Cang Phù", { cls: "c", c: "#ffe9a6", f: 14, lh: 20 })
      + X.btn(DONG, 628, 3, "", "close");
    THE.forEach((t, i) => {
      h += X.btn(TAB, 10 + 70 * i, 28, t, "the", i, {
        sel: this.the === i,
        f: 10,
        st: `white-space:nowrap;${this.the === i ? "color:#fff3b0" : "color:#c9b98f"}`,
      });
    });
    h += X.t(320, 31, 300, 16, `Bạc: <span style="color:#ffd54a">${so(d.gold)}</span> · Xu: <span style="color:#7ee07e">${so(d.xu)}</span>`, { cls: "r", f: 11.5 });
    h += `<div class="a" style="left:4px;top:49px;width:648px;height:358px">` + [this.pSao, this.pKham, this.pPhu, this.pKho][this.the].call(this, d) + `</div>`;
    if (this.hoi) {
      const q = this.hoi;
      h += `<div class="a" style="left:0;top:0;width:656px;height:412px;background:rgba(0,0,0,.52)"></div>`
        + `<div class="a" style="left:178px;top:96px;width:300px;height:210px;background:#1b140c;border:1px solid #9d7a3c;box-shadow:0 8px 24px #000">`
        + X.t(12, 10, 276, 20, esc(q.tde), { cls: "c", c: "#ffd54a", f: 13.5, lh: 20 })
        + X.t(16, 40, 268, 120, q.txt, { cls: "w c", c: "#f3ead7", f: 12, lh: 17 })
        + X.btn(NUT2, 56, 170, "Xác nhận", "ok", "", { f: 12 })
        + X.btn(NUT2, 170, 170, "Hủy", "huy", "", { f: 12 })
        + `</div>`;
    }
    this.w.innerHTML = h;
  },
  // Tab 0: mantle_enpower.ini
  pSao(d) {
    const it = d.it, si = d.saoInfo, dp = d.dpInfo;
    let h = X.im(NEN_PP, 4, 3) + X.im(MUI_TEN, 220, 145)
      + X.t(44, 7, 130, 18, "Hiện tại", { cls: "c", c: "rgb(170,234,236)", f: 12.5 })
      + X.t(274, 7, 130, 18, "Sau thao tác", { cls: "c", c: "rgb(170,234,236)", f: 12.5 });
    if (it) {
      h += X.t(12, 26, 196, 18, esc(it.ten), { cls: "c", c: "#ffff80", f: 11 });
      const curLines = (it.txt || []).map((t) => `<div style="margin-bottom:3px">${esc(t)}</div>`).join("");
      h += `<div class="sc" style="left:14px;top:48px;width:198px;height:245px;color:#daffa5;font-size:11.5px;line-height:15px;white-space:normal;text-shadow:1px 1px 0 #000">${curLines || "Chưa có dòng."}</div>`;
      if (!it.hopLe) {
        h += X.t(244, 80, 195, 80, "Phi phong đang mặc không hỗ trợ tăng sao / đột phá.", { cls: "w c", c: "#ff8a6b", f: 12, lh: 17 });
      } else if (si) {
        h += X.t(242, 26, 196, 18, `${esc(it.ten)} (${it.sao + 1} sao)`, { cls: "c", c: "#ffff80", f: 11 });
        const nextLines = (si.nextTxt || []).map((t) => `<div style="margin-bottom:3px">${esc(t)}</div>`).join("");
        h += `<div class="sc" style="left:244px;top:48px;width:198px;height:245px;color:#7ee07e;font-size:11.5px;line-height:15px;white-space:normal;text-shadow:1px 1px 0 #000">${nextLines}</div>`;
      } else if (dp) {
        h += X.t(242, 26, 196, 18, esc(dp.raTen), { cls: "c", c: "#ffff80", f: 11 });
        const msg = dp.loai === "dp2"
          ? `Mở lỗ khảm thứ ${dp.loMoi} (10 sao)<br>Giữ nguyên đá cũ & phù cũ.<br>${dp.conNgay > 0 ? `<span style="color:#ff8a6b">Còn chờ ${dp.conNgay} ngày</span>` : '<span style="color:#7ee07e">Sẵn sàng đột phá</span>'}`
          : `Đột phá lên <b style="color:#ffd54a">${esc(dp.raTen)}</b><br>Tỉ lệ: <b>${dp.tl}%</b>${dp.maxCp ? `<br>Chúc phúc: ${dp.cp}/${dp.maxCp}` : ""}<br>Đá các lỗ trước thành 10 sao, thêm lỗ mới 0 sao.`;
        h += X.t(246, 60, 195, 150, msg, { cls: "w c", c: "#daffa5", f: 12, lh: 18 });
      } else {
        h += X.t(244, 90, 195, 60, "Đã đạt cấp & sao tối đa.", { cls: "w c", c: "#7ee07e", f: 13 });
      }
    } else {
      // 17/12: nền tối dưới câu báo — trước chữ đỏ đè thẳng lên hình phi phong khó đọc
      h += `<div style="position:absolute;left:95px;top:102px;width:262px;height:50px;background:rgba(10,8,4,.82);border:1px solid #7a6440;border-radius:4px;box-shadow:0 0 8px rgba(0,0,0,.6)"></div>`;
      h += X.t(95, 109, 262, 40, "Đại hiệp chưa mặc Phi Phong.<br>Hãy mặc Phi Phong vào ô trang bị rồi mở lại.", { cls: "w c", c: "#ffb08a", f: 12.5, lh: 18 });
    }
    // chú thích dưới
    let tip = "Tăng sao dùng Tinh Ngọc (100 vạn/lần), thất bại không rớt sao. 10 sao đột phá bằng Thiên Tinh Ngọc / Bách Luyện Thành Cương.";
    if (si) {
      const nv = Math.max(1, Math.min(si.du100, this.nVien));
      const tl = Math.min(100, nv * si.r).toFixed(2);
      tip = `Mỗi ${esc(si.costTen)} +${si.r.toFixed(2)}% (${si.du100} viên = 100%). Chọn ${nv} viên → <b style="color:#7ee07e">${tl}%</b> · Phí ${so(si.tienSao)} lượng.`;
    }
    h += X.t(10, 312, 444, 42, tip, { cls: "w", c: "#d9c89f", f: 11.5, lh: 15 });
    // cột phải
    h += X.im(KHUNG_PHAI, 463, 2) + X.im(KHUNG_TB, 463, 2) + X.im(O_TB, 530, 33);
    h += X.t(473, 12, 156, 18, "Phi Phong đang mặc", { cls: "c", c: "#fff", f: 12 });
    if (it) {
      h += X.icon(it.k, 538, 41, 28, ItemDB) + X.t(469, 86, 164, 18, `${esc(it.ten)} (${it.sao}★)`, { cls: "c", c: "#ffff80", f: 10.5 });
    } else {
      h += X.t(469, 86, 164, 18, "Chưa mặc", { cls: "c", c: "#9a9a9a", f: 10.5 });
    }
    h += X.im(KHUNG_NL, 468, 132) + X.im(O_NL, 533, 176);
    h += X.t(480, 144, 142, 18, "Nguyên liệu", { cls: "c", c: "#fff", f: 12 });
    let act = "", actLab = "Tăng sao", actOff = true;
    if (si) {
      const nv = Math.max(1, Math.min(si.du100, this.nVien));
      const du = si.costCo >= nv && d.gold >= si.tienSao;
      act = "sao"; actLab = "Tăng sao"; actOff = !du;
      h += X.icon(si.costK, 538, 181, 24, ItemDB)
        + X.t(476, 215, 150, 16, esc(si.costTen), { cls: "c", c: "#80ff80", f: 11 })
        + X.t(476, 232, 150, 16, `<span style="color:${si.costCo >= nv ? "#7ee07e" : "#ff6b6b"}">${si.costCo}/${nv}</span> · ${so(si.tienSao)}đ`, { cls: "c", f: 11 });
      const chon = [1, 5, 10, si.du100].filter((v, i, a) => v > 0 && a.indexOf(v) === i).slice(0, 4);
      chon.forEach((v, i) => {
        h += `<div class="b" data-act="nvien" data-n="${v}" style="left:${474 + i * 39}px;top:279px;width:36px;height:20px;border:1px solid ${nv === v ? "#ffd54a" : "#6d5329"};background:${nv === v ? "#3e2b14" : "#1c140b"};font-size:10.5px">${v === si.du100 ? "100%" : v + "v"}</div>`;
      });
    } else if (dp) {
      act = dp.loai === "thuong" ? "dp" : dp.loai === "caoCap" ? "vc" : "dp2";
      actLab = dp.loai === "caoCap" ? "Nâng cấp" : "Đột phá";
      actOff = dp.costCo < dp.costCan || d.gold < dp.tien || (dp.conNgay | 0) > 0;
      h += X.icon(dp.costK, 538, 181, 24, ItemDB)
        + X.t(476, 215, 150, 16, esc(dp.costTen), { cls: "c", c: "#80ff80", f: 11 })
        + X.t(476, 232, 150, 16, `<span style="color:${dp.costCo >= dp.costCan ? "#7ee07e" : "#ff6b6b"}">${dp.costCo}/${dp.costCan}</span> · ${so(dp.tien)}đ`, { cls: "c", f: 11 });
    } else {
      h += X.t(476, 218, 150, 20, "—", { cls: "c", c: "#9a9a9a" });
    }
    h += X.btn(NUT2, 514, 316, actLab, act, "", { off: actOff, f: 11.5 });
    return h;
  },
  // Tab 1: Khảm Tinh Thần Thạch
  pKham(d) {
    const it = d.it;
    let h = X.im(KHAM_NEN, 6, 4);
    h += X.t(16, 14, 404, 18, it ? `${esc(it.ten)} — chọn lỗ để khảm Tinh Thần Thạch` : "Chưa mặc Phi Phong", { cls: "c", c: "#ffd54a", f: 12.5 });
    const lo = (it && it.lo) || [];
    if (this.selLo >= lo.length) this.selLo = 0;
    // 6 ô lỗ khảm xếp 2 hàng trên nền 424×262
    const pos = [[62, 54], [198, 54], [334, 54], [62, 152], [198, 152], [334, 152]];
    lo.forEach((x, i) => {
      const [px, py] = pos[i] || [62 + i * 55, 54], on = this.selLo === i;
      h += `<div class="a pk" data-act="lo" data-n="${i}" style="left:${px - 10}px;top:${py - 4}px;width:96px;height:78px;border:1px solid ${on ? "#ffd54a" : "rgba(130,100,50,.35)"};background:${on ? "rgba(255,213,74,.14)" : "rgba(0,0,0,.35)"}">`
        + X.im(LO_SPR, 31, 6)
        + (x.daK ? X.icon(x.daK, 35, 10, 26, ItemDB) : "")
        + X.t(4, 43, 88, 15, `Lỗ ${i + 1} (${x.sao}★)`, { cls: "c", c: on ? "#ffd54a" : "#e8d9b0", f: 11 })
        + X.t(4, 58, 88, 15, x.da ? esc(x.daTen.replace(" Tinh Thần Thạch", "")) : "Trống", { cls: "c", c: x.da ? "#7ee07e" : "#8d7f63", f: 10.5 })
        + `</div>`;
    });
    const curLo = lo[this.selLo];
    const loDesc = curLo
      ? `Lỗ ${this.selLo + 1} (${curLo.sao}★): ${curLo.da ? `<b style="color:#7ee07e">${esc(curLo.daTen)}</b> — ${esc(curLo.daDong)}` : "Trống — chọn đá bên phải để khảm."}`
      : "Phi phong chưa có lỗ khảm (cần Tuyệt Thế 1 sao trở lên).";
    h += X.t(12, 272, 412, 76, `${loDesc}<br><span style="color:#a99a7c">Lưu ý: không thể tháo đá đã khảm; khảm đè sẽ mất đá cũ; cùng phi phong không khảm trùng loại.</span>`, { cls: "w", c: "#f3ead7", f: 11.5, lh: 16 });
    // danh sách Tinh Thần Thạch bên phải
    h += `<div class="a" style="left:434px;top:4px;width:210px;height:348px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(8, 6, 194, 18, `Tinh Thần Thạch (${(d.daKho || []).length} loại)`, { cls: "c", c: "#ffd54a", f: 12 })
      + `<div class="sc" style="left:4px;top:28px;width:202px;height:316px">`;
    if (!(d.daKho || []).length) {
      h += X.t(10, 20, 180, 40, "Chưa có Tinh Thần Thạch.<br>Mở Tinh Thần Khoáng để nhận.", { cls: "w c", c: "#a99a7c", f: 11.5, lh: 16 });
    } else {
      const usedOther = new Set(lo.filter((x, idx) => idx !== this.selLo && x.da > 0).map((x) => x.da));
      d.daKho.forEach((s, idx) => {
        const y = idx * 46, trung = usedOther.has(s.id), stat = curLo ? fmt(s.nhan, GIA_TRI(s.v, curLo.sao)) : "";
        h += `<div class="a" style="left:2px;top:${y}px;width:186px;height:43px;background:#21190f;border:1px solid #4a3a22">`
          + X.icon(s.k, 4, 9, 24, ItemDB)
          + X.t(32, 3, 102, 16, `${esc(s.ten.replace(" Tinh Thần Thạch", ""))} ×${s.n}`, { c: "#ffd54a", f: 11 })
          + X.t(32, 20, 102, 18, esc(stat), { c: "#daffa5", f: 10 })
          + X.btn(NUT4_NHO, 118, 12, trung ? "Trùng" : "Khảm", "kham", s.id, { off: !curLo || trung, f: 10.5 })
          + `</div>`;
      });
    }
    h += `</div></div>`;
    return h;
  },
  // Tab 2: Thiên Cang Phù (tiangangfu_operator.ini)
  pPhu(d) {
    const it = d.it, modes = ["Chú linh", "Hóa linh", "Thăng linh", "Hoán linh", "Tấn linh"];
    let h = X.im(TGF_NEN, 6, 8)
      + X.t(6, 15, 124, 17, "Thiên Cang Phù", { cls: "c", c: "rgb(225,213,43)", f: 12.5, lh: 17 });
    modes.forEach((lab, i) => {
      h += X.btn(NUT2, 31, 50 + i * 32, lab, "tgfMode", i, { sel: this.tgfMode === i, f: 11.5 });
    });
    h += X.t(14, 232, 108, 86, `Kho phù: <b style="color:#ffd54a">${(d.phuKho || []).reduce((a, p) => a + p.n, 0)}</b><br>Hóa Linh Châu: <b>${d.hoaLinhCo}</b><br>(Hoặc ${d.hoaLinhXu} Xu)`, { cls: "w c", c: "#c9b98f", f: 11, lh: 16 });
    // phải: phù đang chú linh + danh sách thao tác
    const maxLo = (it && it.lo && it.lo.length) || 0, phuOn = (it && it.phu) || [];
    h += `<div class="a" style="left:138px;top:8px;width:504px;height:342px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(10, 6, 484, 18, `${modes[this.tgfMode]} — trên phi phong: ${phuOn.length}/${maxLo} phù`, { c: "#ffd54a", f: 12.5 });
    let rows = [];
    if (this.tgfMode === 0) {
      const coJx = new Set(phuOn.map((p) => p.jx)), day = !it || !it.hopLe || phuOn.length >= maxLo;
      rows = (d.phuKho || []).filter((p) => !coJx.has(p.jx)).map((p) => ({
        ten: `${p.ten} cấp ${p.lv} (×${p.n})`, sub: p.dong, nut: "Chú linh", act: "chuLinh", n: p.k, off: day,
      }));
      if (!rows.length) rows.push({ ten: "Không có phù phù hợp để chú linh (hoặc trùng loại thuộc tính đã gắn).", sub: "", off: true });
    } else if (this.tgfMode === 1) {
      const hl = d.hoaLinhCo > 0 ? "1 Châu" : `${d.hoaLinhXu} Xu`;
      rows = phuOn.map((p) => ({ ten: `${p.ten} cấp ${p.lv}`, sub: `${p.dong} · Tốn ${hl}`, nut: "Hóa linh", act: "hoaLinh", n: p.i, off: d.hoaLinhCo <= 0 && d.xu < d.hoaLinhXu }));
      if (!rows.length) rows.push({ ten: "Phi phong chưa chú linh Thiên Cang Phù nào.", sub: "", off: true });
    } else if (this.tgfMode === 2) {
      rows = (d.phuKho || []).filter((p) => p.canThang).map((p) => ({
        ten: `${p.ten} cấp ${p.lv} (có ${p.n})`, sub: `2 phù giống nhau → cấp ${p.lv + 1}`, nut: "Thăng", act: "thang", n: p.k, off: false,
      }));
      if (!rows.length) rows.push({ ten: "Cần 2 phù giống hệt cùng đầu, chưa đạt cấp tối đa của đầu phù.", sub: "", off: true });
    } else if (this.tgfMode === 3) {
      rows = (d.dauList || []).filter((x) => x.tong >= 5).map((x) => ({
        ten: `Đầu ${x.ten} (có ${x.tong} phù)`, sub: `Đổi 5 phù đầu ${x.ten} → 1 phù cùng đầu cấp ${x.lo} ngẫu nhiên`, nut: "Hoán", act: "hoan", n: x.i, off: false,
      }));
      if (!rows.length) rows.push({ ten: "Cần ít nhất 5 phù cùng đầu (Thanh / Thương / Huyền / Tử / Chu).", sub: "", off: true });
    } else {
      rows = (d.phuKho || []).filter((p) => p.canTan).map((p) => ({
        ten: `${p.ten} cấp ${p.lv} (×${p.n})`, sub: `${p.dong} → đầu ${p.nextDauTen}`, nut: "Tấn linh", act: "tan", n: p.k, off: false,
      }));
      if (!rows.length) rows.push({ ten: "Cần phù đạt cấp tối đa của đầu (trừ đầu Chu).", sub: "", off: true });
    }
    h += `<div class="sc" style="left:8px;top:30px;width:488px;height:304px">`;
    rows.forEach((r, i) => {
      const y = i * 44;
      h += `<div class="a" style="left:0;top:${y}px;width:472px;height:40px;background:#20180e;border:1px solid #4a3a22">`
        + X.t(8, 4, 385, 16, esc(r.ten), { c: "#ffd54a", f: 11.5 })
        + X.t(8, 21, 385, 15, esc(r.sub), { c: "#daffa5", f: 10.5 })
        + (r.act ? X.btn(NUT4_NHO, 400, 10, r.nut, r.act, r.n, { off: r.off, f: 11 }) : "")
        + `</div>`;
    });
    h += `<div style="height:${rows.length * 44}px"></div></div></div>`;
    return h;
  },
  // Tab 3: Kho & Đổi Xu
  pKho(d) {
    let h = `<div class="a" style="left:6px;top:4px;width:320px;height:348px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(8, 6, 304, 18, "Kho Tinh Thần Thạch & Thiên Cang Phù", { cls: "c", c: "#ffd54a", f: 12 })
      + `<div class="sc" style="left:6px;top:28px;width:308px;height:312px">`;
    let y = 0;
    for (const s of d.daKho || []) {
      h += `<div class="a" style="left:0;top:${y}px;width:292px;height:24px;border-bottom:1px solid #352817">`
        + X.icon(s.k, 2, 2, 20, ItemDB) + X.t(26, 4, 220, 16, esc(s.ten), { c: "#f3ead7", f: 11 })
        + X.t(246, 4, 42, 16, `×${s.n}`, { cls: "r", c: "#7ee07e", f: 11 }) + `</div>`;
      y += 24;
    }
    for (const p of d.phuKho || []) {
      h += `<div class="a" style="left:0;top:${y}px;width:292px;height:32px;border-bottom:1px solid #352817">`
        + X.t(4, 2, 240, 14, esc(`${p.ten} cấp ${p.lv}`), { c: "#ffd54a", f: 11 })
        + X.t(4, 16, 240, 14, esc(p.dong), { c: "#a99a7c", f: 10 })
        + X.t(246, 8, 42, 16, `×${p.n}`, { cls: "r", c: "#7ee07e", f: 11 }) + `</div>`;
      y += 32;
    }
    if (!y) h += X.t(10, 20, 280, 20, "Kho đang trống.", { cls: "c", c: "#9a9a9a" });
    h += `<div style="height:${y}px"></div></div></div>`;

    h += `<div class="a" style="left:332px;top:4px;width:310px;height:348px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(8, 6, 294, 18, `Đổi nguyên liệu (đang có ${so(d.xu)} Xu)`, { cls: "c", c: "#ffd54a", f: 12 })
      + `<div class="sc" style="left:6px;top:28px;width:298px;height:312px">`;
    (d.shop || []).forEach((s, idx) => {
      const yy = idx * 34;
      h += `<div class="a" style="left:0;top:${yy}px;width:282px;height:30px;background:#20180e;border:1px solid #4a3a22">`
        + X.icon(s.k, 4, 3, 24, ItemDB)
        + X.t(32, 7, 175, 16, `${esc(s.ten)} (${s.xu} Xu)`, { c: "#f3ead7", f: 11 })
        + X.btn(NUT4_NHO, 210, 5, "Đổi", "mua", s.i, { off: d.xu < s.xu, f: 11 }) + `</div>`;
    });
    h += `<div style="height:${(d.shop || []).length * 34}px"></div></div></div>`;
    return h;
  },
};
