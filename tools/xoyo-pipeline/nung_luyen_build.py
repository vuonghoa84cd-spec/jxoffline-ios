# Nung luyện (dung luyện Văn Cương) — phần 5 hạng mục 9. Nguồn JX9 (bản VN) + XOYO:
#   settings/item/004/fusion.txt (Văn Cương: tên, cấp, dòng magicattrib_ge, loại trang bị được dung luyện)
#   settings/item/004/smeltupgradetable.txt (Văn Cương ↔ Văn Tinh cùng cấp, Văn Tinh nâng/phân giải)
#   settings/item/004/goldequip.txt cột 58/59, platinaequip.txt cột 66/67 (số Văn Cương / phẩm chất tối đa) — JX9 trước, thiếu thì XOYO
#   script/item/item_jingtiekuang.lua, item_jingjingkuang.lua (tỉ lệ mở Tinh Thiết / Tinh Tinh Khoáng)
import json, re, subprocess, sys
J9 = "/tmp/jx9/jxser_v9/server1"
def dec(p):
    out = subprocess.run(["node", "/tmp/tools/dec.mjs", p], capture_output=True, text=True).stdout.split("\n")
    return [l.split("\t") for l in out[1:] if l != ""]
def gbk(p):
    return [l.rstrip("\r\n").split("\t") for l in open(p, encoding="gbk", errors="replace")]
fu = dec(J9 + "/settings/item/004/fusion.txt")[1:]
up = dec(J9 + "/settings/item/004/smeltupgradetable.txt")[1:]
ge9 = [l.rstrip("\n").split("\t") for l in open("/tmp/jx9_ge.txt", encoding="utf8")]
gex = gbk("/tmp/xs/xs/item/004/magicattrib_ge.txt")
KEY = ["do_hurt_p", "anti_do_hurt_p", "anti_hitrecover", "fasthitrecover_yan_v", "anti_poisontimereduce_p", "poisontimereduce_p",
       "coldenhance_p", "freezetimereduce_p", "do_stun_p", "anti_do_stun_p", "anti_stuntimereduce_p", "stuntimereduce_p",
       "lifereplenish_p", "manareplenish_p", "lifereplenish_v", "manareplenish_v", "lifemax_yan_p", "manamax_yan_p",
       "sorbdamage_yan_p", "anti_enhancehit_rate", "anti_physicsres_yan_p", "anti_poisonres_yan_p", "anti_coldres_yan_p",
       "anti_fireres_yan_p", "anti_lightingres_yan_p"]
HE = {"金": "metal", "木": "wood", "水": "water", "火": "fire", "土": "earth"}
def key5(mi):
    s = gex[mi][0]
    m = re.search("对(.)系的?伤害增加", s)
    if m: return "me2%sdamage_p" % HE[m.group(1)]
    m = re.search("(?:减少来自|受到)(.)系", s)
    if m: return "%s2medamage_p" % HE[m.group(1)]
    raise Exception(s)
vc = {}
for i, r in enumerate(fu):
    p, lv, mi = int(r[3]), int(r[13]), int(r[14])
    fam = (p - 1) // 10
    k = KEY[fam] if fam < 25 else key5(mi)
    g = ge9[mi] if mi < len(ge9) else None
    v = int(g[5]) if g and len(g) > 5 and g[5].strip() else int(gex[mi][5])
    loai = [int(x) for x in r[15:21] if x.strip()]
    ten = r[0].strip()
    if fam >= 25: ten = "%sNgũ Hành Văn Cương · %s [Cấp %d]" % ("Nghịch " if fam >= 30 else "", ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"][(fam - 25) % 5], lv)
    vc[p] = {"n": ten, "lv": lv, "ho": fam, "k": k, "v": v, "loai": loai, "khoa": int(r[21] or 0) if len(r) > 21 and r[21].strip() else 0}
# Văn Cương p (cấp < 10) + Văn Tinh cùng cấp -> Văn Cương p+1; Văn Tinh: 2 -> 1 cấp cao hơn (bUpgrade=1)
vt = {}
for r in up:
    gp = int(r[3]); jp = int(r[7]); bu = int(r[8] or 0); rj = int(r[12]) if r[12].strip() else 0
    vc[gp]["vt"] = jp
    vt[jp] = {"n": vc[gp]["n"].replace("Văn Cương", "Văn Tinh"), "vc": gp, "len": rj if bu == 1 else 0, "lv": vc[gp]["lv"], "ho": vc[gp]["ho"]}
# quặng
def quang(f):
    s = subprocess.run(["node", "/tmp/tools/dec.mjs", J9 + "/script/item/" + f], capture_output=True, text=True).stdout
    return [[float(a), int(b), int(c)] for a, b, c in re.findall(r"nRate=\s*([\d.]+),\s*tbProp=\{(\d+),\d+,(\d+),", s)]
q_tt = [[r, p] for r, g, p in quang("item_jingtiekuang.lua")]
q_tinh = [[r, p] for r, g, p in quang("item_jingjingkuang.lua")]
# sức chứa trang bị
g9 = [l.rstrip("\n").split("\t") for l in open("/tmp/jx9_gold.txt", encoding="utf8")]
p9 = [l.rstrip("\n").split("\t") for l in open("/tmp/jx9_plat.txt", encoding="utf8")]
gx = gbk("/tmp/xs/xs/item/004/goldequip.txt"); px = gbk("/tmp/xs/xs/item/004/platinaequip.txt")
def cot(tab, n, a, b):
    if n < len(tab) and len(tab[n]) > b and tab[n][a].strip() and tab[n][b].strip() and int(tab[n][a]) > 0: return [int(tab[n][a]), int(tab[n][b])]
    return None
mon = json.load(open("/mnt/user-data/uploads/JXOFFLINE/_sao-luu/p5-thu/mon-nl.json", encoding="utf8"))
cap = {}; nguon = {"jx9": 0, "xoyo": 0}
import unicodedata
def nz(s): s = unicodedata.normalize("NFC", str(s)).lower().replace("[thiên tứ]", ""); return re.sub(r"[^a-zà-ỹđ ]", "", s).split()
def cungBo(a, b): return nz(a)[:2] == nz(b)[:2]
bo = 0
for k, n, t, gr in mon:
    if t == 13 and k not in cap: cap[k] = [2, 10]
    row = int(k.split(":")[2]); plat = str(n).startswith("[Thiên Tứ]")
    tj = (p9 if plat else g9); jn = tj[row][0].strip() if row < len(tj) else ""
    if jn and not cungBo(jn, n): bo += 1; continue  # dòng JX9 là món khác (Node đánh số riêng) -> không dung luyện
    a = (cot(p9, row, 65, 66) if plat else cot(g9, row, 57, 58))
    if a: nguon["jx9"] += 1
    else:
        a = (cot(px, row, 65, 66) if plat else cot(gx, row, 57, 58))
        if a: nguon["xoyo"] += 1
    if a: cap[k] = [a[0], min(a[1], 10)]
    elif t == 13: cap[k] = [2, 10]  # Ngũ Hành ấn của Node (JX9 không ghi) — mặc định của em: 2 Ngũ Hành Văn Cương, phẩm chất 10
out = {"vc": vc, "vt": vt, "quangTT": q_tt, "quangTinh": q_tinh, "mon": cap}
json.dump(out, open(sys.argv[1], "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(len(vc), len(vt), len(q_tt), len(q_tinh), len(cap), nguon, "bo", bo)
