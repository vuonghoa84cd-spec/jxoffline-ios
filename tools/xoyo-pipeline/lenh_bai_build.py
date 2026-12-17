# Phần 5 hạng mục 7 (bộ lệnh bài): bổ sung dữ liệu bộ Phong Vân Tái Khởi / Tinh Thần Lăng Không vào assets/data/ace-items.json
#  - JX9 settings/item/004/goldequip.txt (+ magicattrib_ge, goldequipres): Thanh Câu 905-1044 (Node thiếu — chỗ đó ACE là [Thiên Tứ]),
#    Tinh Sương 5379-5608, Nguyệt Khuyết 5670-5899 (bỏ 20 dòng phái 10 Hoa Sơn — Node bỏ phái này), dòng thuộc tính của Minh Phượng / Đằng Long
#    2745-3204 (Node rỗng). Tên "Kim Phượng" (ACE dịch) -> "Minh Phượng" (JX9).
#  - XOYO settings/item/004/goldequip.txt: Nhật Diệu 6218-6447 (JX9 không có) — tên dịch Hán Việt theo bảng chữ ghép từ tên JX9/XOYO cùng dòng.
#  Khóa mới "ace:pv:<dòng>" (không đè ace:pe), bộ "pv:<mã bộ>". Hình mặc lấy theo món cùng vị trí của bộ Vân Lộc (Thanh Câu) / Đằng Long (Tinh Thần).
import json, sys, os
SRC = sys.argv[1]; OUT = sys.argv[2]
d = json.load(open(SRC, encoding='utf8')); it = d['items']; base = d['base']; suites = d['suites']
ATTR = {a['id']: a['key'] for a in json.load(open('/mnt/user-data/uploads/JXOFFLINE/assets/data/attr.json'))['attrs']}
J = [l.split('\t') for l in open('/tmp/jx9_gold.txt', encoding='utf8').read().split('\n')]
JG = [l.split('\t') for l in open('/tmp/jx9_ge.txt', encoding='utf8').read().split('\n')]
X = [l.decode('gbk', 'replace').split('\t') for l in open('/tmp/xs/xs/item/004/goldequip.txt', 'rb').read().split(b'\r\n')]
XG = [l.decode('gbk', 'replace').split('\t') for l in open('/tmp/xs/xs/item/004/magicattrib_ge.txt', 'rb').read().split(b'\r\n')]
HV = json.load(open('/tmp/hv.json', encoding='utf8')); HV['曜'] = 'Diệu'
ICONS = set(l.strip().lstrip('/') for l in open('/mnt/user-data/uploads/JXOFFLINE/_sao-luu/p5-thu/icons.txt', encoding='utf8') if l.strip())
SPRMAP = json.load(open('/mnt/user-data/uploads/JXOFFLINE/_sao-luu/p5-thu/spr-map.json', encoding='utf8'))
# XOYO mã thuộc tính >= 259 khác bảng ACE (đã đối chiếu ở hạng mục 5)
XMAP = {259: None, 260: None, 263: 'anti_physicsres_yan_p', 264: 'anti_poisonres_yan_p', 265: 'anti_coldres_yan_p', 266: 'anti_fireres_yan_p', 267: 'anti_lightingres_yan_p',
        268: 'anti_allres_yan_p', 269: 'anti_sorbdamage_yan_p', 270: 'anti_block_rate', 271: 'anti_enhancehit_rate', 261: 'do_stun_p', 262: 'anti_do_stun_p',
        304: 'enhancehiteffect_rate', 305: 'anti_enhancehiteffect_rate'}
n = lambda v: int(float(v)) if v not in (None, '') and v.strip('-').replace('.', '').isdigit() else 0
def mag(G, ids, xoyo=False):
    out = []
    for i in ids:
        if not i or i >= len(G): continue
        c = G[i]; a = n(c[4]); k = (XMAP.get(a) if xoyo and a >= 259 else ATTR.get(a))
        if not k: print('bo thuoc tinh', i, a, file=sys.stderr); continue
        out.append([k, n(c[6]) or n(c[5]), n(c[5]), n(c[6]) or n(c[5]), n(c[7]), n(c[9]) if len(c) > 9 else 0])
    return out
def req(c):
    r, o = [], {}
    for i in range(34, 45, 2):
        t, v = n(c[i]), n(c[i + 1])
        if not t: continue
        if ATTR.get(t): r.append([ATTR[t], v])
        o.update({32: {'str': v}, 33: {'dex': v}, 34: {'vit': v}, 35: {'eng': v}, 36: {'lv': v}, 37: {'ser': v}, 38: {'sex': 'f' if v == 1 else 'm'}, 39: {'fac': v}}.get(t, {}))
    b = []
    for i in range(13, 32, 3):
        t = n(c[i]); mn, mx = n(c[i + 1]), n(c[i + 2])
        if t and ATTR.get(t) and (mn or mx): b.append([ATTR[t], mx or mn, mn])
    return b, r, o
def icon(spr):
    p = spr.replace('\\', '/').lstrip('/'); q = p[4:] if p.lower().startswith('spr/') else p; png = q[:-4] + '.png'
    if png in ICONS: return png, True
    if p in SPRMAP: return SPRMAP[p], True
    return png, False
stat = {'moi': 0, 'iconThieu': 0, 'magic': 0, 'ten': 0}
def them(T, r, ten, ref, xoyo, setName):
    c = T[r]; b, rq, o = req(c)
    ids = [n(c[i]) for i in range(46, 52)]
    k = 'ace:pv:%d' % r; R = it[ref]
    ic, co = icon(c[4])
    if not co: stat['iconThieu'] += 1
    su = n(c[52])
    x = {'k': k, 'n': ten, 't': n(c[2]), 'p': n(c[3]), 'gr': 'bachkim', 'lv': o.get('lv', 1), 's': n(c[9]) if c[9] != '' and 0 <= n(c[9]) <= 4 else -1,
         'f': o.get('fac', -1), 'x': o.get('sex', -1), **({'g': R['g']} if 'g' in R else {}), **({'id': R['id']} if 'id' in R else {}),
         'ic': ic if co else R['ic'], **({} if co else {'icGoc': ic}), 'c': [max(1, n(c[6])), max(1, n(c[7]))],
         'suite': su, 'suiteKey': 'pv:%s:%d' % (MA[setName], su), 'ace': 1, 'bo': setName, 'magic': mag(XG if xoyo else JG, ids, xoyo)}
    if x['t'] != R['t'] and {x['t'], R['t']} <= {0, 1}: print('sua loai vu khi', k, x['n'], x['t'], '->', R['t'], file=sys.stderr); x['t'] = R['t']  # JX9 ghi Phi Đao là cận chiến
    assert (x['t'], x['f']) == (R['t'], R['f']), (k, ref)
    it[k] = x
    base[k] = {'cl': n(c[11]) or 10, 'price': n(c[10]), 'intro': c[8].strip(), 'base': b, 'req': rq, **o}
    S = suites.setdefault('pv:%s:%d' % (MA[setName], su), {'id': su, 'act': 7, 'items': []}); S['items'].append({'k': k, 'n': ten, 't': x['t']})
    d['catalog'].setdefault('bachkim', []).append(k); stat['moi'] += 1
    return k
BO = {}
MA = {'Thanh Câu': 'tc', 'Tinh Sương': 'ts', 'Nguyệt Khuyết': 'nk', 'Nhật Diệu': 'nd'}
def bo(ten, ks): BO.setdefault(ten, []).extend(ks)
# 1. Phong Vân: món sẵn có của Node
for ten, a in (('Thanh Câu', 1045), ('Vân Lộc', 1135), ('Thương Lang', 1365), ('Huyền Viên', 1595), ('Tử Mãng', 1825), ('Kim Ô', 2055), ('Bạch Hổ', 2285), ('Xích Lân', 2515), ('Minh Phượng', 2745), ('Đằng Long', 2975)):
    e = 1135 if ten == 'Thanh Câu' else a + 230
    for r in range(a, e):
        k = 'ace:pe:%d' % r; x = it[k]
        if x['n'].startswith('Kim Phượng'):
            x['n'] = 'Minh Phượng' + x['n'][len('Kim Phượng'):]; stat['ten'] += 1
            for S in suites.values():
                for y in S.get('items', []):
                    if y['k'] == k: y['n'] = x['n']
        jm = mag(JG, [n(J[r][i]) for i in range(46, 52)])
        if len(x.get('magic') or []) < len(jm): x['magic'] = jm; stat['magic'] += 1
        bo(ten, [k])
# 2. Thanh Câu 905-1044 (thiếu trong Node)
bo('Thanh Câu', [them(J, r, J[r][0].strip(), 'ace:pe:%d' % (r + 230), False, 'Thanh Câu') for r in range(905, 1045)])
# 3. Tinh Thần
def dong(T, a, m=250): return [r for r in range(a, a + m) if req(T[r])[2].get('fac', -1) != 10][:230]  # bỏ phái 10 (Hoa Sơn)
bo('Tinh Sương', [them(J, r, J[r][0].strip().replace('Tinh Sương-', 'Tinh Sương '), 'ace:pe:%d' % (2975 + i), False, 'Tinh Sương') for i, r in enumerate(dong(J, 5379))])
bo('Nguyệt Khuyết', [them(J, r, J[r][0].strip(), 'ace:pe:%d' % (2975 + i), False, 'Nguyệt Khuyết') for i, r in enumerate(dong(J, 5670))])
def hv(zh): return ' '.join(HV.get(ch, '?') for ch in zh.replace('之', ''))
bo('Nhật Diệu', [them(X, 6218 + i, hv(X[6218 + i][0]), 'ace:pe:%d' % (2975 + i), True, 'Nhật Diệu') for i in range(230)])
# JX9 VN ghi Nguyệt Khuyết = đúng chỉ số Tinh Sương (chưa làm xong), XOYO thì cả 3 bộ đều có nhưng số XOYO gấp 2–4 lần bản VN.
# -> Nguyệt Khuyết / Nhật Diệu = chỉ số JX9 của món Tinh Sương cùng vị trí × (XOYO món đó / XOYO Tinh Sương cùng vị trí), từng dòng.
XTS = dong(X, 5379); XNK = dong(X, 5670)
_q = []
for i, r in enumerate(dong(J, 5379)):
    for jl, xl in zip(it['ace:pv:%d' % r]['magic'], mag(XG, [n(X[XTS[i]][c]) for c in range(46, 52)], True)):
        if jl[0] == xl[0] and xl[1]: _q.append(jl[1] / xl[1])
_q.sort(); HS = _q[len(_q) // 2]; print('he so VN/XOYO (trung vi)', round(HS, 3), file=sys.stderr)
def xmag(r): return mag(XG, [n(X[r][i]) for i in range(46, 52)], True)
TL = {}
for ten, rows, xrows in (('Nguyệt Khuyết', dong(J, 5670), XNK), ('Nhật Diệu', list(range(6218, 6448)), list(range(6218, 6448)))):
    q = {'lifemax_yan_v': [], 'manamax_yan_v': []}
    for i, r in enumerate(rows):
        for la, lb in zip(xmag(XTS[i]), xmag(xrows[i])):
            if la[0] == lb[0] and la[0] in q and la[1]: q[la[0]].append(lb[1] / la[1])
    TL[ten] = {kk: (sorted(v)[len(v) // 2] if v else 1) for kk, v in q.items()}
print('ti le bo', TL, file=sys.stderr)
for ten, rows, xrows in (('Nguyệt Khuyết', dong(J, 5670), XNK), ('Nhật Diệu', list(range(6218, 6448)), list(range(6218, 6448)))):
    for i, r in enumerate(rows):
        k = 'ace:pv:%d' % r; jts = it['ace:pv:%d' % dong(J, 5379)[i]]['magic']; a = xmag(XTS[i]); b = xmag(xrows[i]); out = []
        for j, L in enumerate(b):
            # XOYO Nhật Diệu đổi dòng "sinh lực / nội lực tối đa (điểm)" thành "%" (165–175 %) — bản VN không có mức đó: giữ dòng điểm của Tinh Sương
            # × tỉ lệ dòng điểm cùng loại của bộ (TL[ten][khóa])
            if j < len(jts) and L[0] in ('lifemax_yan_p', 'manamax_yan_p') and jts[j][0] == L[0][:-1] + 'v':
                f = TL[ten][jts[j][0]]; out.append([jts[j][0], round(jts[j][1] * f), round(jts[j][2] * f), round(jts[j][3] * f), -1, 0]); continue
            if j < len(a) and j < len(jts) and a[j][0] == L[0] == jts[j][0] and a[j][1]:
                f = L[1] / a[j][1]; out.append([L[0], round(jts[j][1] * f), round(jts[j][2] * f), round(jts[j][3] * f), L[4], L[5]])
            else:
                out.append([L[0], max(1, round(L[1] * HS)), max(1, round(L[2] * HS)), max(1, round(L[3] * HS)), L[4], L[5]]); print('dong rieng XOYO x he so', k, L[0], file=sys.stderr)
        it[k]['magic'] = out
d['built'] = d.get('built', '') + ' +p5-lenh-bai'
json.dump(d, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
json.dump(BO, open(os.path.join(os.path.dirname(OUT), 'lenh-bai-bo.json'), 'w', encoding='utf8'), ensure_ascii=False)
print(stat, {k: len(v) for k, v in BO.items()})
# Nhật Diệu Lệnh (Node chưa có — chép từ Nguyệt Khuyết Lệnh ace:ms:4878)
d2 = json.load(open(OUT, encoding='utf8'))
x = dict(d2['items']['ace:ms:4878']); x.update({'k': 'ace:pvl:nd', 'n': 'Nhật Diệu Lệnh', 'intro': 'Lệnh bài bộ Nhật Diệu, có thể đến thợ rèn thần bí đổi 1 món trong bộ Nhật Diệu<enter><enter><bclr=pink>Võ Lâm Offline<bclr>'})
d2['items']['ace:pvl:nd'] = x
if 'ace:ms:4878' in d2['base']: d2['base']['ace:pvl:nd'] = dict(d2['base']['ace:ms:4878'], intro=x['intro'])
json.dump(d2, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
