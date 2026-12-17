# SỬA LỖI LỆCH DÒNG (13/12): dựng lại hình mặc 13 bộ Hoàng Kim trong jxchar-xoyo.json.
# Lỗi cũ (hk_pack.py + ts_need.py): lấy số bộ phận goldequipres.txt làm số dòng npcres -> mọi món mang hình của dòng KẾ TIẾP
# (vd "Minh Phượng Anh Hùng Thương" hiện 鸣凤之霸王宝刀, nón Thiếu Lâm hiện nón Thiên Vương). Đúng: dòng = số bộ phận - 1
# (giống build_data.py của ngoại trang XOYO). wAssoc cũ lấy mã hình Node của món (nhiều món Node mang mã hình sai loại) -> nay
# chọn hàng bộ động tác Node khớp nhất với hình thật của dòng XOYO (đủ khung nhất cho 14 động tác đi bộ + cưỡi ngựa).
# Chạy: python3 ts_need2.py <xs/npcres> <xs>  (ra need-hk2.json)  rồi  python3 hk_pack2.py
import os,json,struct
R=os.path.expanduser('~/mnt/JXOFFLINE'); T=R+'/tools/xoyo-pipeline/ts'; J=R+'/assets/web/jxchar'; XD=J+'/spr/npcres/xoyo/'
OFF=5000
N=json.load(open(T+'/need-hk2.json'))
M=json.load(open(J+'/jxchar.json')); acts=M['acts']; ai={a:i for i,a in enumerate(acts)}
base={f[0]:f for f in M['files']}
P=json.load(open(J+'/jxchar-xoyo.json.bak_hk'))   # gói ngoại trang XOYO TRƯỚC khi ghép Hoàng Kim
P.pop('wAssoc',None); P.pop('thay',None)
fidx={f[0]:i+1 for i,f in enumerate(P['files'])}
hc={k:v for k,v in json.load(open(T+'/hdr.json')).items() if v}  # đầu SPR đã đọc ở lần trước
LS={d:set(os.listdir(XD+d)) for d in ('man','woman')}
def hdr(rel):
    if rel in hc: return hc[rel]
    p=XD+rel; v=None; d,f=rel.split('/',1)
    if f in LS.get(d,()):
        b=open(p,'rb').read(18)
        if len(b)>=18 and b[:4]==b'SPR\0':
            fr=struct.unpack('<H',b[12:14])[0]; dirs=struct.unpack('<H',b[16:18])[0] or 1
            if dirs==1 and fr>=8 and fr%8==0: dirs=8
            v=[fr,dirs]
    hc[rel]=v; return v
def fi(rel):
    h=hdr(rel)
    if h: name='xoyo/'+rel[:-4]; e=[name,h[0],h[1],max(1,h[0]//h[1])]
    elif rel[:-4] in base: name=rel[:-4]; e=list(base[name][:4])
    else: return 0
    if name not in fidx: P['files'].append(e); fidx[name]=len(P['files'])
    return fidx[name]
dem={}
for sx in ('m','f'):
    parts=set(M['sex'][sx]['rows'].keys())
    S=P['sex'].setdefault(sx,{}).setdefault('rows',{})
    for part,mp in N['map'][sx].items():
        if part not in parts: continue
        for row,d in mp.items():
            key=str(OFF+int(row))
            if key in S.get(part,{}): continue   # dòng ngoại trang XOYO sẵn có (cùng dòng npcres) — giữ
            arr=[0]*len(acts); hit=0
            for col,rel in d.items():
                if col in ai:
                    k=fi(rel)
                    if k: arr[ai[col]]=k; hit+=1
            if hit>=10: S.setdefault(part,{})[key]=arr; dem[(sx,part)]=dem.get((sx,part),0)+1
# dòng XOYO "rỗng" (chỉ có ô khiên / cổ cầm mặc định, không có khung đứng / chạy) = bộ của phái KHÁC giới tính (Thiếu Lâm chỉ nam,
# Nga Mi / Thúy Yên chỉ nữ): bỏ, để jx-char.js dùng hình bản Node của món (bảng 'thay' dưới đây) thay vì vẽ khung sai động tác
KEY=[ai[a] for a in ('FreeStand1','FreeStand2','FreeStand3','NormalRun','FreeRun')]
BO_RONG=0
for sx in ('m','f'):
    S=P['sex'][sx]['rows']; goc=json.load(open(J+'/jxchar-xoyo.json.bak_hk'))['sex'].get(sx,{}).get('rows',{}) if sx=='m' or True else {}
    for part,mp in list(S.items()):
        for key,arr in list(mp.items()):
            if key in goc.get(part,{}): continue
            if part in ('head','body','rweapon') and sum(1 for i in KEY if arr[i])<3:
                del mp[key]; BO_RONG+=1
                for phu in {'head':('hair',),'body':('shoulder','lhand','rhand'),'rweapon':('lweapon','rweaponFx','lweaponFx')}[part]: S.get(phu,{}).pop(key,None)
print('bo dong rong',BO_RONG)
# bộ động tác: hàng Node (1..62, có hình) mà các động tác logic trỏ tới có khung trong dòng XOYO nhiều nhất
wA={}
import glob
def gbn(n): return n.encode('gbk').decode('latin1')
NP=os.path.expanduser('~/xs2/xs/npcres/')   # bảng npcres XOYO đầy đủ (giải từ _sao-luu/p5-thu/xoyo-settings.tgz)
EQ={sx:[l.split('\t')[0] for l in open(NP+gbn(cn+'主角右手武器.txt'),encoding='gbk',errors='replace').read().splitlines()] for sx,cn in (('m','男'),('f','女'))}
KW=[('缠手',1),('鸳鸯刀',14),('双刀',14),('双剑',14),('锤',17),('飞刀',20),('袖箭',20),('飞镖',20),('暗器',20),('棍',11),('杖',11),('枪',8),('血刃',5),('刀',5),('剑',2),('寒铁',2)]
for sx in ('m','f'):
    A=M['sex'][sx]['assoc']; RW=P['sex'][sx]['rows'].get('rweapon',{})
    cand=[r for r in range(1,63) if str(r) in M['sex'][sx]['rows']['rweapon'] and r not in (34,37,43,49,50,51,52,61,62)]
    for key,arr in RW.items():
        if int(key)<OFF+2: continue
        best=None
        for r in cand:
            sc=sum(1 for tb in (A['walk'],A['ride']) for a in tb[r-1] if a>=0 and arr[a] and '_000_' not in P['files'][arr[a]-1][0])  # chỉ tính khung có vũ khí thật (bỏ hình tay không _000_)
            if best is None or sc>best[0]: best=(sc,r)
        if best[0]==0: best=(0,1)  # không có khung vũ khí nào (triền thủ / tay không) -> bộ động tác tay không
        # hòa điểm: chọn theo loại vũ khí trong tên dòng XOYO (棍/杖 chém, 枪 đâm, 锤 nện, 刀 chém, 剑 đâm, song đao/kiếm kéo, ám khí)
        ten=EQ[sx][int(key)-OFF] if int(key)-OFF<len(EQ[sx]) else ''
        kw=next((v for kk,v in KW if kk in ten),None)
        if kw and (best[0]==0 and kw==20 or sum(1 for tb in (A['walk'],A['ride']) for a in tb[kw-1] if a>=0 and arr[a] and '_000_' not in P['files'][arr[a]-1][0])==best[0]): best=(best[0],kw)
        if key not in wA or best[0]>wA[key][0]: wA[key]=best
P['wAssoc']={k:v[1] for k,v in wA.items()}
# vũ khí: dòng XOYO của giới tính này thiếu khung Đứng chiến đấu / Đánh (vd. nam dòng 34/37/43 trỏ sang hình nữ không có) -> bỏ dòng,
# jx-char.js dùng vũ khí bản Node cùng loại (wAssoc) thay vì vẽ vũ khí trên lưng / tay không khi đứng, đánh
for sx in ('m','f'):
    A=M['sex'][sx]['assoc']; S=P['sex'][sx]['rows']; goc=json.load(open(J+'/jxchar-xoyo.json.bak_hk'))['sex'].get(sx,{}).get('rows',{})
    for key,arr in list(S.get('rweapon',{}).items()):
        if key in goc.get('rweapon',{}) or key not in P['wAssoc']: continue
        row=A['walk'][P['wAssoc'][key]-1]
        if P['wAssoc'][key]>1 and any(row[j]>=0 and not arr[row[j]] for j in (0,9)):
            for phu in ('rweapon','lweapon','rweaponFx','lweaponFx'): S.get(phu,{}).pop(key,None)
            print('bo vu khi thieu khung',sx,key)
# món -> mã hình
IT=json.load(open(R+'/assets/data/ace-items.json'))['items']
TEN=['Thanh Câu','Vân Lộc','Thương Lang','Huyền Viên','Tử Mãng','Kim Ô','Bạch Hổ','Xích Lân','Minh Phượng','Đằng Long','Tinh Sương','Nguyệt Khuyết','Nhật Diệu']
out={}; bo=[]; PART_OF={'helm':'head','armor':'body','weapon':'rweapon'}
for row,(g,res) in N['item'].items():
    k=None
    for kk in ('ace:pv:'+row,'ace:pe:'+row):
        x=IT.get(kk)
        if x and any(t in x.get('n','') for t in TEN): k=kk; break
    if not k: bo.append(row); continue
    xh=OFF+res; p=PART_OF[g]
    if not any(str(xh) in P['sex'][sx]['rows'].get(p,{}) for sx in ('m','f')): bo.append(row); continue
    out[k]=xh
    for sx in ('m','f'):   # giới tính không có hình XOYO của món -> hình bản Node của chính món (mã id)
        if str(xh) not in P['sex'][sx]['rows'].get(p,{}) and g!='weapon' and IT[k].get('id'):
            P.setdefault('thay',{}).setdefault(sx,{}).setdefault(g,{}).setdefault(str(xh),IT[k]['id'])
P['note']=(P.get('note','')+' | + hình mặc 13 bộ Hoàng Kim (dòng = bộ phận - 1, tools/xoyo-pipeline/ts/hk_pack2.py 13/12)')
json.dump(P,open(J+'/jxchar-xoyo.json','w'),separators=(',',':'))
json.dump({'_ghiChu':'Mã hình mặc XOYO (5000 + dòng npcres; dòng = số bộ phận goldequipres.txt - 1) của 13 bộ Hoàng Kim — tools/xoyo-pipeline/ts/hk_pack2.py (13/12 sửa lệch 1 dòng)','items':out},open(R+'/assets/data/hinh-xoyo-hk.json','w'),ensure_ascii=False,separators=(',',':'))
print('files',len(P['files']),'rows',dem,'mon',len(out),'bo',len(bo),'wAssoc',len(P['wAssoc']))
