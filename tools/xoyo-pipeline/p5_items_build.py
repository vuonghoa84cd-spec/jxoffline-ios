# Phần 5 — vật phẩm thật cho các hạng mục (anh Khoai 12/12 21:20: "vật phẩm đi kèm ... chưa có thì lấy tài nguyên jx9 / xoyo bổ sung").
# Khóa "p5:<nhóm>:<id>" (id = ParticularType của XOYO / JX9; Node đã dùng các số này cho món khác nên không dùng "ace:ms:").
# Hình: tools/xoyo-pipeline/p5ico (SPR XOYO unpak -> assets/web/icon/item/p5/*.png, bảng _sao-luu/p5-thu/p5ico.json).
import json, sys
ICO = {k.lower(): v for k, v in json.load(open(sys.argv[1], encoding="utf8")).items()}
def ic(spr, du="item/christmas/high_blue.png"):
    return ICO.get(spr.lower().replace("/", "\\"), du)
def gbk(p): return [l.rstrip("\r\n").split("\t") for l in open(p, encoding="gbk", errors="replace")]
MS = {int(r[3]): r for r in gbk("/tmp/xs/xs/item/004/magicscript.txt")[1:] if len(r) > 4 and r[3].isdigit()}
out = {}
def them(k, n, spr, intro, **kw):
    out[k] = {"n": n, "g": 6, "d": 1, "p": 0, "gr": "vp", "ktc": 1, "stack": 1, "ic": ic(spr) if spr.startswith("\\") else spr, "c": [1, 1], "intro": intro, **kw}
sp = lambda p: MS[p][4] if p in MS else ""
# ---- Danh Hiệp (XOYO 名侠) ----
TEN = ["", "Thiên Vân Tử", "Linh Khấp", "Cát Hiển Dương", "Ngọc Diện Thần Thương", "Bạch Sương Sương", "Trừng Hành", "Lang Vương A Lý", "Âu Dương Giới Hoài", "Thẩm Điềm Ân", "Mạnh Kính Đình",
       "Mạnh Thương Lãng", "Tần Ỷ Phong", "Yên Hiểu Thiến", "Đan Tư Nam", "Tang Châu", "Nhạc Nhị Nương", "Mạc Sầu", "Đồng Tịch Nhan", "Vương Tá", "Huyền Bi"]
TIN = {5573: 1, 5571: 2, 5566: 3, 5570: 4, 5567: 5, 5565: 6, 5568: 7, 5569: 8, 5572: 9, 5574: 10, 6881: 11, 6877: 12, 6878: 13, 6883: 14, 6879: 15, 6882: 16, 6880: 17, 6884: 18, 6875: 19, 6876: 20}
dh = {"hd": "dh"}
them("p5:dh:5562", "Danh Hiệp Giản Lục", sp(5562), "Dùng ở cửa sổ Danh Hiệp › Chiêu mộ (Danh Hiệp 1–10), có cơ hội nhận Tín vật Danh Hiệp, Linh Khí Đan, Tẩy Tủy Phạt Mạch Đan.", dung={"loai": "p5", **dh, "viec": "thuHoi"})
them("p5:dh:6872", "Danh Sĩ Giản Lục", sp(6872), "Dùng ở cửa sổ Danh Hiệp › Chiêu mộ (Danh Hiệp 11–20).", dung={"loai": "p5", **dh, "viec": "thuHoi"})
them("p5:dh:5563", "Linh Khí Đan", sp(5563), "Nâng cấp Danh Hiệp 1–10.", dung={"loai": "p5", **dh, "viec": "mo"})
them("p5:dh:6873", "Bồi Nguyên Đan", sp(6873), "Nâng cấp Danh Hiệp 11–20.", dung={"loai": "p5", **dh, "viec": "mo"})
them("p5:dh:5564", "Tẩy Tủy Phạt Mạch Đan", sp(5564), "Tẩy tủy (tăng tư chất) và đột phá Danh Hiệp 1–10.", dung={"loai": "p5", **dh, "viec": "mo"})
them("p5:dh:6874", "Tý Ngọ Địch Hồn Đan", sp(6874), "Tẩy tủy và đột phá Danh Hiệp 11–20.", dung={"loai": "p5", **dh, "viec": "mo"})
for p, i in TIN.items():
    them(f"p5:dh:{p}", f"Tín Vật {TEN[i]}", sp(p), f"Gom đủ 20 Tín vật để chiêu mộ Danh Hiệp {TEN[i]}; dùng thêm để thăng giai.", dung={"loai": "p5", **dh, "viec": "xem", "n": str(i)})
them("p5:dh:6885", "Danh Sĩ Tín Vật", sp(6885), "Tín vật Danh Hiệp dùng chung (đổi thành Tín vật Danh Hiệp 11–20 bất kỳ).", dung={"loai": "p5", **dh, "viec": "mo"})
SP = {6557: 2, 6558: 8, 6559: 5, 6560: 3, 6561: 4, 6562: 10}
for p, i in SP.items(): them(f"p5:dh:{p}", f"Tẩy Tủy Đan của {TEN[i]}", sp(p), f"Tẩy tủy riêng cho Danh Hiệp {TEN[i]}.", dung={"loai": "p5", **dh, "viec": "xem", "n": str(i)})
PHAM = ["Phàm", "Lương", "Trân", "Cực", "Tuyệt"]; HE = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"]
for e in range(5):
    for q in range(5):
        p = 5575 + e * 5 + q
        them(f"p5:dh:{p}", f"{PHAM[q]} · {HE[e]} Phù Văn", sp(p), f"Ngũ Hành Phù phẩm {PHAM[q]} hệ {HE[e]} — khảm vào ô {HE[e]} của Danh Hiệp (+{[100,200,500,1000,2000][q]} chiến lực).", dung={"loai": "p5", **dh, "viec": "phu"})
for p, n, t in [(5600, "Phù Văn Bảo Hạp", "Mở nhận 1 Phù Văn (95% phổ thông, 5% cao cấp)."), (5601, "Phù Văn Thập Toàn Bảo Hạp", "Mở nhận 10 Phù Văn."),
                (5602, "Cực Phẩm Phù Văn Bảo Hạp", "Mở nhận 1 Phù Văn Cực phẩm ngẫu nhiên hệ."), (5603, "Tuyệt Phẩm Phù Văn Bảo Hạp", "Mở nhận 1 Phù Văn Tuyệt phẩm ngẫu nhiên hệ.")]:
    them(f"p5:dh:{p}", n, sp(p), t, dung={"loai": "p5", **dh, "viec": "moHop", "n": str(p)})
QY = ["Ngọc Giải Trãi", "Phù Dung Hoa", "Kim Quân Yêu Bài", "Cổ Thôn Liệt Tửu", "Trúc Tiết Tiên", "Liệt Diễm Mai Côi", "Thúy Ngọc Trúc Chi", "Kim Cương Kinh", "Uyên Ương Hí Thủy Đồ", "Đôn Hoàng Kỳ Kinh", "Mặc Lan Đồ", "Võ Đang Thái Cực Kiếm"]
QYT = ["Chính Đạo Bất Cô", "Tranh Nghiên Đấu Diễm", "Kháng Kim Nghĩa Sĩ", "Đại Cừu Đắc Báo", "Cân Quắc Anh Hào", "Nhất Kiến Khuynh Tâm", "Cao Phong Lượng Tiết", "Danh Sư Cao Đồ", "Phu Xướng Phụ Tùy", "Trí Dũng Song Toàn", "Thiết Diện Vô Tư", "Võ Đang Cao Đồ"]
for i in range(12): them(f"p5:dh:{6886+i}", QY[i], sp(6886 + i), f"Vật Tình Duyên tổ hợp \"{QYT[i]}\" — mỗi cái +2–6 kinh nghiệm Tình Duyên.", dung={"loai": "p5", **dh, "viec": "tdXem", "n": str(i + 1)})
# ---- Môn Khách ----
mk = {"loai": "p5", "hd": "mk", "viec": "dungVat"}
them("p5:mk:4345", "Uy Danh Viễn Bá", sp(4345), "Sử dụng nhận 100 điểm Uy Vọng (Môn Khách).", dung={**mk, "n": "4345"})
them("p5:mk:4346", "Uy Chấn Bát Phương", sp(4346), "Sử dụng nhận 500 điểm Uy Vọng (Môn Khách).", dung={**mk, "n": "4346"})
them("p5:mk:4347", "Thư Chiêu Mộ Môn Khách Tạm Thời", sp(4347), "Sử dụng thuê 1 môn khách tạm thời 7 ngày (gia hạn nếu đang có).", dung={**mk, "n": "4347"})
# ---- Kinh mạch mở rộng ----
km = {"loai": "p5", "hd": "kmr", "viec": "dungVat"}
them("p5:km:4134", "Chân Nguyên Đan", "item/script/wusetang.png", "Sử dụng nhận 1 điểm Chân Nguyên. 5 Chân Nguyên Đan đổi 1 Huyền Nguyên Đan.", dung={**km, "n": "4134"})
them("p5:km:4962", "Huyền Nguyên Đan", sp(4962), "Sử dụng nhận 1 điểm Huyền Nguyên — dùng xung huyệt Kinh mạch mở rộng.", dung={**km, "n": "4962"})
them("p5:km:4964", "Đại Huyền Nguyên Đan", sp(4964), "Sử dụng nhận 100 điểm Huyền Nguyên.", dung={**km, "n": "4964"})
them("p5:km:4963", "Định Mạch Đan", sp(4963), "Sử dụng nhận 1 Định Mạch Đan (Kinh mạch mở rộng). 5 Hộ Mạch Đơn đổi 1 Định Mạch Đan.", dung={**km, "n": "4963"})
# ---- Phi phong ----
ss = gbk("/tmp/xs/xs/item/004/starstone.txt")[1:]
import subprocess
vn = subprocess.run(["node", "/tmp/tools/dec.mjs", "/tmp/jx9/jxser_v9/server1/settings/item/004/starstone.txt"], capture_output=True, text=True).stdout.split("\n")[2:]
vn = {int(r.split("\t")[3]): r.split("\t")[0].strip() for r in vn if r.count("\t") > 4}
for r in ss:
    if len(r) < 5 or not r[3].isdigit(): continue
    i = int(r[3])
    them(f"p5:ss:{i}", vn.get(i, f"Tinh Thần Thạch {i}"), r[4], "Bảo thạch có năng lực đặc biệt, có thể khảm lên Phi Phong; năng lực phát huy theo cấp và sao của lỗ khảm.", dung={"loai": "p5", "hd": "pp", "viec": "mo"})
them("p5:pp:5017", "Hóa Linh Châu", sp(5017), "Dùng để hóa linh (tháo) Thiên Cang Phù khỏi phi phong.", dung={"loai": "p5", "hd": "pp", "viec": "mo"})
DAU = ["Thanh", "Thương", "Huyền", "Tử"]
for d in range(4):
    for e in range(5):
        p = 5020 + d * 5 + e
        them(f"p5:pp:{p}", f"{DAU[d]} - Thiên Cang Phù Bao - {HE[e]}", sp(p), f"Mở nhận 1 Thiên Cang Phù đầu \"{DAU[d]}\" hệ {HE[e]} ngẫu nhiên (vào Kho phi phong).", dung={"loai": "p5", "hd": "pp", "viec": "moBao", "n": f"{d}:{e}"})
them("p5:pp:5047", "Thiên Cang Phù Bao - Thanh", sp(5047), "Mở nhận 1 Thiên Cang Phù đầu \"Thanh\" ngẫu nhiên hệ (vào Kho phi phong).", dung={"loai": "p5", "hd": "pp", "viec": "moBao", "n": "0:-1"})
# ---- Huyền Kim các cấp (JX9: cùng mã 6,1,3151/3152, khác cấp vật phẩm) ----
for lv in range(2, 11): them(f"p5:hk:{lv}", f"Huyền Kim [cấp {lv}]", "item/christmas/high_blue.png", f"Huyền Kim cấp {lv} (giá trị {3**(lv-1)}) — nguyên liệu nâng cấp trang bị Huyền Kim. 3 viên cùng cấp ghép thành 1 viên cấp cao hơn.", dung={"loai": "p5", "hd": "hbk", "viec": "mo"})
for lv in range(2, 5): them(f"p5:ct:{lv}", f"Huyền Kim Chi Tinh [cấp {lv}]", "item/christmas/high_yellow.png", f"Huyền Kim Chi Tinh cấp {lv} — chế trang bị bộ Phong Vân cấp {lv} thành Huyền Kim.", dung={"loai": "p5", "hd": "hbk", "viec": "mo"})
# ---- Văn Cương (JX9 genre 8) ----
NL = json.load(open("/tmp/w/assets/data/nung-luyen.json", encoding="utf8"))
fu = gbk("/tmp/xs/xs/item/004/fusion.txt")
for p, x in NL["vc"].items():
    spr = fu[int(p)][4] if int(p) < len(fu) else ""
    them(f"p5:vc:{p}", x["n"], spr, "Văn Cương thí luyện từ Tinh Thiết Khoáng có thể gia tăng sức mạnh trang bị (dung luyện ở Thợ Rèn).", dung={"loai": "p5", "hd": "nl", "viec": "dsTb"}, vc=int(p))
json.dump({"_ghiChu": "Phần 5 — tools/xoyo-pipeline/p5_items_build.py", "items": out}, open(sys.argv[2], "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
miss = [k for k, v in out.items() if v["ic"] in ("item/christmas/high_blue.png",) and not k.startswith("p5:hk")]
print(len(out), "thieu hinh", miss[:20])
