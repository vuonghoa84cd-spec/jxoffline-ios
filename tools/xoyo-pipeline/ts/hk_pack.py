# Đóng gói hình mặc 13 bộ Hoàng Kim XOYO vào jxchar-xoyo.json (GHÉP thêm, không xóa dòng ngoại trang cũ) + bảng mã hình món
# assets/data/hinh-xoyo-hk.json { items: { khóa: mã hình 5000+dòng }, set } và pack.wAssoc { mã vũ khí 5000+dòng: mã vũ khí Node cũ (bộ động tác) }.
# Chạy: python3 hk_pack.py hdr   (đọc đầu SPR đã thu nhỏ -> ts/hdr.json, chạy lại được)  |  python3 hk_pack.py pack
import os,sys,json,struct,time
R=os.path.expanduser('~/mnt/JXOFFLINE'); T=R+'/tools/xoyo-pipeline/ts'; J=R+'/assets/web/jxchar'; XD=J+'/spr/npcres/xoyo/'
OFF=5000
def hdrs():
    t=time.time(); H=json.load(open(T+'/hdr.json')) if os.path.exists(T+'/hdr.json') else {}
    CAN=set(x for x in open(T+'/need-hk-con.txt').read().split('\n') if x)
    for d in ('man','woman'):
        for f in os.listdir(XD+d):
            rel=d+'/'+f
            if rel in H or rel not in CAN: continue
            if time.time()-t>150: break
            b=open(XD+rel,'rb').read(18)
            if len(b)<18 or b[:4]!=b'SPR\0': H[rel]=None; continue
            fr=struct.unpack('<H',b[12:14])[0]; dirs=struct.unpack('<H',b[16:18])[0] or 1
            if dirs==1 and fr>=8 and fr%8==0: dirs=8
            H[rel]=[fr,dirs]
    json.dump(H,open(T+'/hdr.json','w')); print('hdr',len(H),int(time.time()-t))
def pack():
    N=json.load(open(T+'/need-hk.json')); H=json.load(open(T+'/hdr.json'))
    M=json.load(open(J+'/jxchar.json')); acts=M['acts']; ai={a:i for i,a in enumerate(acts)}
    base={f[0]:f for f in M['files']}  # tên không đuôi -> mục gói Node
    P=json.load(open(J+'/jxchar-xoyo.json'))
    fidx={f[0]:i+1 for i,f in enumerate(P['files'])}
    def fi(rel):
        name=None
        if H.get(rel): name='xoyo/'+rel[:-4]; e=[name,H[rel][0],H[rel][1],max(1,H[rel][0]//H[rel][1])]
        elif rel[:-4] in base: name=rel[:-4]; e=list(base[name][:4])
        else: return 0
        if name not in fidx: P['files'].append(e); fidx[name]=len(P['files'])
        return fidx[name]
    dem={}
    for sx in ('m','f'):
        parts=set(M['sex'][sx]['rows'].keys())
        S=P['sex'].setdefault(sx,{}).setdefault('rows',{})
        for part,m in N['map'][sx].items():
            if part not in parts: continue
            for row,d in m.items():
                arr=[0]*len(acts); hit=0
                for col,rel in d.items():
                    if col in ai:
                        k=fi(rel)
                        if k: arr[ai[col]]=k; hit+=1
                if hit>=10: S.setdefault(part,{})[str(OFF+int(row))]=arr; dem[(sx,part)]=dem.get((sx,part),0)+1
    # món -> mã hình; vũ khí giữ bộ động tác theo mã cũ của món
    IT=json.load(open(R+'/assets/data/ace-items.json'))['items']
    TEN=['Thanh Câu','Vân Lộc','Thương Lang','Huyền Viên','Tử Mãng','Kim Ô','Bạch Hổ','Xích Lân','Minh Phượng','Đằng Long','Tinh Sương','Nguyệt Khuyết','Nhật Diệu']
    out={}; wA=P.setdefault('wAssoc',{}); bo=0; coRow={sx:P['sex'][sx]['rows'] for sx in ('m','f')}
    PART_OF={'helm':'head','armor':'body','weapon':'rweapon'}
    for row,(g,res) in N['item'].items():
        k=None
        for kk in ('ace:pv:'+row,'ace:pe:'+row):
            x=IT.get(kk)
            if x and any(t in x.get('n','') for t in TEN): k=kk; break
        if not k: bo+=1; continue
        xh=OFF+res; p=PART_OF[g]
        if not any(str(xh) in coRow[sx].get(p,{}) for sx in ('m','f')): bo+=1; continue
        out[k]=xh
        if g=='weapon' and IT[k].get('id'): wA.setdefault(str(xh),IT[k]['id'])
    P['note']=(P.get('note','')+' | + hình mặc 13 bộ Hoàng Kim Phong Vân / Tinh Thần (goldequipres.txt, tools/xoyo-pipeline/ts/hk_pack.py)')
    json.dump(P,open(J+'/jxchar-xoyo.json','w'),separators=(',',':'))
    json.dump({'_ghiChu':'Mã hình mặc XOYO (5000 + dòng npcres theo goldequipres.txt) của 13 bộ Hoàng Kim — tools/xoyo-pipeline/ts/hk_pack.py','items':out},open(R+'/assets/data/hinh-xoyo-hk.json','w'),ensure_ascii=False,separators=(',',':'))
    print('files',len(P['files']),'rows',dem,'mon',len(out),'bo',bo,'wAssoc',len(wA))
{'hdr':hdrs,'pack':pack}[sys.argv[1]]()
