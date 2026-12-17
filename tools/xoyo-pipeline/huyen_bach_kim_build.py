# Phần 5 hạng mục 8: dữ liệu Huyền Kim / Bạch Kim -> assets/data/huyen-bach-kim.json
#  JX9: settings/item/004/platinaequip.txt (cột "thuộc tính 0 cấp / 10 cấp"), magicattrib_ge.txt, settings/task/equipex/platina_def.txt (Bạch Kim:
#  Hoàng Kim GOLDID -> Bạch Kim PLATINAID, TASKRATE), settings/item/platina_magicrate.txt + platina_magicattr.txt (2 thuộc tính ẩn cấp 5–9).
#  Món Tinh Thần (ace:pv 5379+, 5670+, 6218+): JX9 không có dòng Huyền Kim -> tỉ lệ 10 cấp / 0 cấp theo XOYO platinaequip.
import json, sys
ATTR = {a['id']: a['key'] for a in json.load(open('/mnt/user-data/uploads/JXOFFLINE/assets/data/attr.json'))['attrs']}
d = json.load(open(sys.argv[1], encoding='utf8')); it = d['items']
JP = [l.split('\t') for l in open('/tmp/jx9_plat.txt', encoding='utf8').read().split('\n')]
JG = [l.split('\t') for l in open('/tmp/jx9_ge.txt', encoding='utf8').read().split('\n')]
XP = [l.decode('gbk', 'replace').split('\t') for l in open('/tmp/xs/xs/item/004/platinaequip.txt', 'rb').read().split(b'\r\n')]
XG = [l.decode('gbk', 'replace').split('\t') for l in open('/tmp/xs/xs/item/004/magicattrib_ge.txt', 'rb').read().split(b'\r\n')]
n = lambda v: int(float(v)) if v not in (None, '') and v.strip('-').replace('.', '').isdigit() else 0
def ge(G, i):
    if not i or i >= len(G): return None
    c = G[i]; return (n(c[4]), n(c[6]) or n(c[5]))
out = {'hk': {}, 'bk': {}, 'an': {}}
# Huyền Kim: món bộ Phong Vân (ace:pe 905–3204 + ace:pv Thanh Câu 905–1044) -> [[khóa, trị 0 cấp, trị 10 cấp], ...]
def tu_jx(r):
    c = JP[r]; L = []
    for j in range(6):
        a, b = ge(JG, n(c[46 + 2 * j])), ge(JG, n(c[47 + 2 * j]))
        if a and b and a[0] == b[0] and ATTR.get(a[0]): L.append([ATTR[a[0]], a[1], b[1]])
        elif a and ATTR.get(a[0]): L.append([ATTR[a[0]], a[1], a[1]])
    return L
for r in range(905, 3205):
    for k in ('ace:pe:%d' % r, 'ace:pv:%d' % r):
        if k in it and r < len(JP) and JP[r][0]:
            L = tu_jx(r)
            if L: out['hk'][k] = {'bo': None, 'l': L}  # rỗng (Đằng Long…): làm như Tinh Thần ở dưới
# Tinh Thần: trị 0 cấp = dòng món (ace-items), 10 cấp = 0 cấp × (XOYO 10 cấp / XOYO 0 cấp)
for k, x in it.items():
    r0 = int(k.split(':')[2]) if k.split(':')[-1].isdigit() else 0
    if not (k.startswith('ace:pv:') or (k.startswith('ace:pe:') and 905 <= r0 <= 3204)) or k in out['hk']: continue
    r = int(k.split(':')[2]); c = XP[r] if r < len(XP) else None
    if not c: continue
    L = []
    for j, m in enumerate(x['magic']):
        a, b = ge(XG, n(c[46 + 2 * j])), ge(XG, n(c[47 + 2 * j]))
        f = (b[1] / a[1]) if a and b and a[0] == b[0] and a[1] else 1.05
        L.append([m[0], m[1], max(m[1], round(m[1] * f))])
    out['hk'][k] = {'bo': x.get('bo'), 'l': L}
# cấp Huyền Kim Chi Tinh cần + ngày khóa theo khoảng dòng (JX9 fantasygoldequip_head.lua TB_GOLD_EQUIP_TO_UP_ID_INTERVAL / TB_FANSTAY_...)
out['khoang'] = [[905, 1134, 1, [10, 11, 12, 13, 14, 15, 16, 17, 19, 21]], [1135, 1364, 1, [120, 134, 150, 168, 188, 210, 235, 263, 294, 329]],
  [1365, 1594, 1, [400, 448, 501, 561, 628, 703, 787, 881, 986, 1104]], [1595, 1824, 2, [1000, 1120, 1254, 1404, 1572, 1760, 1971, 2207, 2471, 2767]],
  [1825, 2054, 2, [3000, 3360, 3763, 4214, 4719, 5285, 5919, 6629, 7424, 8314]], [2055, 2284, 2, [6000, 6720, 7526, 8429, 9440, 10572, 11840, 13260, 14851, 16633]],
  [2285, 2514, 3, [16000, 17920, 20070, 22478, 25175, 28196, 31579, 35368, 39612, 44365]], [2515, 2744, 3, [20000, 22400, 25088, 28098, 31469, 35245, 39474, 44210, 49515, 55456]],
  [2745, 2974, 3, [24000, 26880, 30105, 33717, 37763, 42294, 47369, 53053, 59419, 66549]], [2975, 3204, 4, [30000, 33600, 37632, 42147, 47204, 52868, 59212, 66317, 74275, 83188]]]
# Bạch Kim
DEF = [l.split('\t') for l in open('/tmp/jx9_pdef.txt', encoding='utf8').read().split('\n')[1:] if l.strip()]
PMR = [l.split('\t') for l in open('/tmp/jx9_pmr.txt', encoding='utf8').read().split('\n')[1:] if l.strip()]
PMA = [l.split('\t') for l in open('/tmp/jx9_pma.txt', encoding='utf8').read().split('\n')]
ten = lambda s: s.strip().lower()
for c in DEF:
    pid, gid, rate = n(c[1]), n(c[2]), float(c[3] or 1)
    kp, kg = 'ace:pe:%d' % pid, 'ace:ge:%d' % gid
    if kp not in it or kg not in it: print('bo BK', c, file=sys.stderr); continue
    an = {}
    for p in PMR:
        if ten(p[10]) != ten(c[0]): continue
        lv, sk = n(p[1]), n(p[2]); ch = []
        for q in range(3):
            rt, idx = n(p[4 + 2 * q]), n(p[5 + 2 * q])
            if rt and 0 < idx < len(PMA) and ATTR.get(n(PMA[idx][0])): ch.append([rt, ATTR[n(PMA[idx][0])], n(PMA[idx][1])])
        an.setdefault(str(sk), {})[str(lv)] = ch
    out['bk'][kp] = {'goc': kg, 'tl': rate, 'l': tu_jx(pid), 'an': an}
json.dump(out, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('hk', len(out['hk']), 'bk', len(out['bk']), 'bk co an', sum(1 for v in out['bk'].values() if v['an']))
