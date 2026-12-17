# Danh Hiệp (XOYO 名侠 / servant) — phần 5 hạng mục 10. Nguồn: XOYO settings/servant/*.txt + script/servant/*.lua
# + script/skill/npc/servant_skill.lua (thuộc tính tuyệt kỹ, nội suy tuyến tính cấp 1 -> 60) + settings/skills.txt (tên tuyệt kỹ).
import json, re, sys
S = "/tmp/xs/xs/servant/"
def tab(f): return [l.rstrip("\r\n").split("\t") for l in open(S + f, encoding="gbk")]
def bo(f):  # bảng có nhóm (setname ở cột 0)
    r = tab(f); h = r[0]; out = {}; cur = None
    for x in r[1:]:
        if x[0].strip(): cur = x[0].strip(); out[cur] = []; continue
        out[cur].append({h[i]: x[i] for i in range(1, len(h)) if i < len(x)})
    return out
TEN = {1: "Thiên Vân Tử", 2: "Linh Khấp", 3: "Cát Hiển Dương", 4: "Ngọc Diện Thần Thương", 5: "Bạch Sương Sương", 6: "Trừng Hành", 7: "Lang Vương A Lý",
       8: "Âu Dương Giới Hoài", 9: "Thẩm Điềm Ân", 10: "Mạnh Kính Đình", 11: "Mạnh Thương Lãng", 12: "Tần Ỷ Phong", 13: "Yên Hiểu Thiến", 14: "Đan Tư Nam",
       15: "Tang Châu", 16: "Nhạc Nhị Nương", 17: "Mạc Sầu", 18: "Đồng Tịch Nhan", 19: "Vương Tá", 20: "Huyền Bi"}
KY = {2019: "Thần Thiền Trượng Pháp", 2020: "Diệt Tích Hắc Sát", 2021: "Ngọc Cung Tâm Lãnh", 2022: "Lang Khiếu Ảnh Lâm", 2023: "Thần Long Bãi Vĩ",
      2024: "Ngân Quang Hàn Tinh", 2025: "Huyết Nguyệt Chi Thương", 2026: "Phi Phượng Cửu Thiên", 2027: "Thiên Lôi Vô Vọng", 2028: "Truy Tinh Cản Nguyệt",
      2630: "Bá Vương Thương Pháp", 2631: "La Hán Kim Thân", 2632: "Bạch Lộ Ngưng Sương", 2633: "Ngọc Hồ Băng Tâm", 2634: "Bạch Ngọc Tri Chu",
      2635: "Đạp Tuyết Vô Ngân", 2636: "Hư Hoài Nhược Cốc", 2637: "Nguyệt Mãn Tây Lâu", 2638: "Bạch Hạc Xung Thiên", 2639: "Kiếm Tâm Thông Minh"}
HE = {1: "Kim", 2: "Mộc", 3: "Thủy", 4: "Hỏa", 5: "Thổ"}
sk = {}
for l in open("/tmp/xs/xs/skills.txt", encoding="gbk", errors="replace"):
    c = l.rstrip("\r\n").split("\t")
    if len(c) > 74 and c[2].isdigit() and int(c[2]) in KY: sk[int(c[2])] = c[73]
lua = open("/tmp/xoyo/Ui+Script_Client_Xoyo/script/skill/npc/servant_skill.lua", encoding="gbk").read()
attr = {}
for m in re.finditer(r"(\w+)=\{ *--[^\n]*\n(.*?)\n\t\},", lua, re.S):
    attr[m.group(1)] = [[a, int(b), int(c)] for a, b, c in re.findall(r"(\w+)=\{\{\{1,(\d+)\},\{60,(\d+)\}", m.group(2))]
sv = tab("servant.txt"); h = sv[0]; ds = []
for x in sv[1:]:
    d = dict(zip(h, x)); i = int(d["id"]); s = int(d["skill"])
    ds.append({"id": i, "ten": TEN[i], "zh": d["name"], "tin": int(d["medium"]), "mo": int(d["unlockneed"]), "ky": s, "kyTen": KY[s], "ts": attr[sk[s]],
               "lv": d["levelset"], "rank": d["rankset"], "grow": d["growset"], "power": d["powerset"], "q0": int(d["basequality"]), "ql": int(d["qualitylimit"]),
               "qp": int(d["qualitypowerthousandths"]) / 1000, "he": int(d["series"]), "res": d["standing"].split("/")[-1].replace("_st02.spr", "")})
lv = {k: [{"lv": int(r["level"]), "n": int(r["count"] or 0), "p": int(r["powerinfluence"] or 0), **({"pha": {"wl": r["breakworldlevel"], "k": int(r["breakmaterial"]), "n": int(r["breakmaterialcount"]), "ql": int(r["breakgrowuplimit"])}} if r.get("break") == "1" else {})} for r in v] for k, v in bo("levelset.txt").items()}
lvMat = {k: int(v[0]["material"]) for k, v in bo("levelset.txt").items()}
rank = {k: [{"r": int(r["rank"]), "n": int(r["breakcount"] or 0), "p": int(r["power"] or 0), "ql": int(r["growlimit"] or 0), "wl": r["worldlevel"]} for r in v] for k, v in bo("rankset.txt").items()}
grow = {k: {"k": [int(z) for z in v[0]["material"].split(",")], "n": int(v[0]["count"]), "line": v[0]["growline"]} for k, v in bo("growset.txt").items()}
line = {k: [[int(r["range"]), int(r["randommin"]), int(r["randommax"])] for r in v] for k, v in bo("growline.txt").items()}
power = {k: [[int(r["power"]), int(r["skilllevel"])] for r in v] for k, v in bo("powerset.txt").items()}
st = [dict(zip(["id", "p", "he", "pw", "xp", "lv", "ra"], map(int, x))) for x in tab("elemstone.txt")[1:] if x[0].strip()]
qy = []
for x in tab("qingyuan_config.txt")[1:]:
    if not x[0].strip(): continue
    qy.append({"id": int(x[0]), "zh": x[1], "ds": [int(z) for z in x[2:7] if z.strip()], "k": int(x[7]), "at": [int(z) for z in x[8:13] if z.strip()]})
qyu = [dict(zip(["lv", "pw", "wl", "xp", "a", "b", "n"], [int(c) if c.lstrip("-").isdigit() else c for c in x])) for x in tab("qingyuan_upgrade.txt")[1:] if x[0].strip()]
act = [[int(x[0]), x[1]] for x in tab("activeset.txt")[1:] if x[0].strip()]
out = {"ds": ds, "lvSet": lv, "lvMat": lvMat, "rankSet": rank, "growSet": grow, "growLine": line, "powerSet": power, "da": st, "qy": qy, "qyLen": qyu, "act": act, "he": HE}
json.dump(out, open(sys.argv[1], "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(len(ds), {k: len(v) for k, v in lv.items()}, lvMat, list(rank), grow, line, {k: len(v) for k, v in power.items()}, len(st), len(qy), len(qyu), act)
print(ds[0]); print(ds[10]["ts"], ds[19]["ts"])
