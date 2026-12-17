# Dựng hình NPC (SPR) cho quái / boss Hành Hiệp - Bạo Loạn mà CLIEN_ACEV5 không có hình (hình mới của nhánh dev): lấy thẳng ảnh tài liệu
# (quai.webp / doitruong.webp: 1 khung đứng; b22xx_d.webp: hoạt ảnh đứng) -> thu về cỡ SPR gốc (ảnh tài liệu lớn hơn 1.34 lần), đặt chân ở
# điểm neo 120,151.5 của khung 240x240, 8 hướng (1,2,3 lật ngang), file "chết" mờ dần. Ghi assets/web/npc/spr/npcres/mel/hh<id>/ + đăng ký
# types/files trong npc.json (kiểu "hh<id>") + assets/data/hh-hinh.json. Chạy: python3 build-hh-hinh-tailieu.py <thư mục tài liệu> <VL_ROOT>
import json, os, sys, struct, hashlib
from PIL import Image
DOC, ROOT = sys.argv[1], sys.argv[2]
TL = 1 / 1.34; CW, CH, AX, AY = 240, 240, 120, 151.5
data = open(os.path.join(DOC, "data.js"), encoding="utf8").read()
import re, subprocess
SH = json.loads(subprocess.check_output(["node", "-e", "const vm=require('vm'),fs=require('fs');const D=vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8')+';D');process.stdout.write(JSON.stringify(D.sh))", os.path.join(DOC, "data.js")]))
HH = os.path.join(ROOT, "assets/data/hh-hinh.json"); HJ = json.load(open(HH, encoding="utf8"))
NPCJ = os.path.join(ROOT, "assets/web/npc/npc.json"); NJ = json.load(open(NPCJ, encoding="utf8"))
CAN = {"quai": ["2241", "2243", "2244", "2245", "2263"], "boss": ["2266", "2267", "2274", "2280", "2282", "2283", "2286", "2298", "2301", "2304"]}

def khung_tai_lieu(tab, id_):
    if tab == "boss" and int(id_) >= 2294:
        im = Image.open(os.path.join(DOC, f"img/b{id_}_d.webp")); out = []
        for i in range(getattr(im, "n_frames", 1)): im.seek(i); out.append(im.convert("RGBA").copy())
        return out, 110
    sheet, pre = ("quai", "q") if tab == "quai" else ("doitruong", "b")
    x, y, w, h = SH[sheet]["v"][pre + id_]
    return [Image.open(os.path.join(DOC, f"img/{sheet}.webp")).convert("RGBA").crop((x, y, x + w, y + h))], 200

def chan(im):  # điểm chân: hàng thấp nhất có điểm ảnh đặc (bóng mờ < 200), giữa các điểm đặc của 12% dưới thân
    a = im.getchannel("A").load(); W, H = im.size
    rows = [yy for yy in range(H) if any(a[xx, yy] >= 200 for xx in range(W))]
    if not rows: return W / 2, H
    y1 = rows[-1]; y0 = max(rows[0], y1 - int((y1 - rows[0]) * 0.12))
    xs = [xx for yy in range(y0, y1 + 1) for xx in range(W) if a[xx, yy] >= 200]
    return sum(xs) / len(xs), y1 + 1

def dung(frames):
    fs = [f.resize((max(1, round(f.width * TL)), max(1, round(f.height * TL))), Image.LANCZOS) for f in frames]
    fx, fy = chan(fs[0]); out = []
    for f in fs:
        c = Image.new("RGBA", (CW, CH), (0, 0, 0, 0)); c.alpha_composite(f, (int(round(AX - fx)), int(round(AY - fy)))); out.append(c)
    return out

def spr(dirs_frames, interval):  # dirs_frames: 8 x n ảnh RGBA 240x240
    allf = [f for d in dirs_frames for f in d]
    big = Image.new("RGB", (CW, CH * len(allf)))
    for i, f in enumerate(allf): big.paste(f.convert("RGB"), (0, i * CH))
    q = big.quantize(colors=255, method=Image.MEDIANCUT); pal = q.getpalette()[:255 * 3]; pal += [0] * (255 * 3 - len(pal))
    qi = q.load(); tab = []; data = b""
    for i, f in enumerate(allf):
        bb = f.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox() or (0, 0, 1, 1)
        x0, y0, x1, y1 = bb; w, h = x1 - x0, y1 - y0; a = f.load(); body = bytearray(struct.pack("<HHhh", w, h, x0, y0))
        for yy in range(y0, y1):
            xx = x0
            while xx < x1:
                al = a[xx, yy][3]; al = 0 if al <= 8 else al
                n = 1
                while xx + n < x1 and n < 255 and ((a[xx + n, yy][3] if a[xx + n, yy][3] > 8 else 0) == al): n += 1
                body += bytes([n, al])
                if al: body += bytes(qi[xx + k, i * CH + yy] for k in range(n))
                xx += n
        tab.append((len(data), len(body))); data += bytes(body)
    hdr = b"SPR\0" + struct.pack("<HHhhHHHH", CW, CH, 0, 0, len(allf), 255, 8, interval) + b"\0" * 12
    return hdr + bytes(pal) + b"".join(struct.pack("<II", o, l) for o, l in tab) + data, len(allf)

ACTS = ["fightStand", "stand1", "stand2", "fightWalk", "walk", "fightRun", "run", "hurt", "die", "attack1", "attack2", "magic", "sit", "jump"]
for tab, ids in CAN.items():
    for id_ in ids:
        fr, iv = khung_tai_lieu(tab, id_); fr = dung(fr)
        lat = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in fr]
        dirs = [fr if d in (0, 4, 5, 6, 7) else lat for d in range(8)]
        key = "hh" + id_; d0 = f"spr/npcres/mel/{key}"; os.makedirs(os.path.join(ROOT, "assets/web/npc", d0), exist_ok=True)
        st, n = spr(dirs, iv)
        chet_fr = [[Image.blend(Image.new("RGBA", (CW, CH)), fr[0], 1 - k / 8) for k in range(8)] for _ in range(8)]
        for d in (1, 2, 3): chet_fr[d] = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in chet_fr[d]]
        die, nd = spr(chet_fr, 80)
        files = {f"{d0}/{key}_st.spr": (st, n, iv), f"{d0}/{key}_die.spr": (die, nd, 80)}
        danh = os.path.join(DOC, f"img/b{id_}_danh_d.webp"); co_danh = os.path.exists(danh)
        if co_danh:  # hoạt ảnh đánh của tài liệu (Huyết Ma)
            im = Image.open(danh); fa = []
            for i in range(getattr(im, "n_frames", 1)): im.seek(i); fa.append(im.convert("RGBA").copy())
            fa = dung(fa); la = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in fa]
            at, na = spr([fa if d in (0, 4, 5, 6, 7) else la for d in range(8)], 70)
            files[f"{d0}/{key}_at.spr"] = (at, na, 70)
        for p, (b, nf, ivv) in files.items():
            open(os.path.join(ROOT, "assets/web/npc", p), "wb").write(b)
            NJ["files"][p] = {"path": p, "src": "tai-lieu:Hành Hiệp và Bạo Loạn", "bytes": len(b), "md5": hashlib.md5(b).hexdigest(), "w": CW, "h": CH, "cx": 0, "cy": 0, "frames": nf, "dirs": 8, "interval": ivv, "per": nf // 8, "extra": 0, "bbox": [60, 40, 180, 170], "anchor": [AX, AY], "anchorRule": "chân nhân vật"}
        NJ["types"][key] = {"dir": d0, "kind": "NormalNpc", "acts": {a: ({"file": f"{d0}/{key}_die.spr", "ms": 80} if a == "die" else {"file": f"{d0}/{key}_at.spr", "ms": 70} if co_danh and a in ("attack1", "attack2", "magic") else {"file": f"{d0}/{key}_st.spr", "ms": iv}) for a in ACTS}, "missing": [], "shadow": True}
        HJ[tab][id_] = key
        print(key, n, len(st), len(die))
json.dump(NJ, open(NPCJ, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
json.dump(HJ, open(HH, "w", encoding="utf8"), ensure_ascii=False, indent=1)
