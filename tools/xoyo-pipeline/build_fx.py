# Mặt nạ / vòng sáng / huân chương XOYO -> dữ liệu + tấm hình (chuẩn client XOYO):
#  - mặt nạ: config.Feature = dòng settings/npcs.txt (feature+1) -> NpcResType (vẽ bằng kho NPC của Node + npc-xoyo.json), tên Việt maskvi.py
#  - vòng sáng: halo.feature -> settings/npcres/状态图形对照表.txt dòng feature+1 (男角色 spr, 类型 Head/Body/Foot, 动画帧间隔)
#  - huân chương: settings/transmog/medal.txt (spr, skillid, charm, renown) + script/skill/transmog/transmog.lua (chỉ số)
# Tấm hình: assets/web/titles/xoyo/*.png (dải ngang như assets/web/titles/g_*.png của Node — danhhieu.js)
import os,sys,json,struct,zlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from maskvi import V as MASKVI
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); DATA=os.path.join(R,'assets/data/xoyo-ngoaitrang.json')
U=os.path.expanduser('~/w/out/unpak XOYO/'); FX=os.path.expanduser('~/w/out/fx/unpak XOYO/')
OUT=os.path.join(R,'assets/web/titles/xoyo'); os.makedirs(OUT,exist_ok=True)
exec(open(os.path.expanduser('~/w/h.py')).read().split('for p in')[0])
gbk=lambda s:s.encode('gbk').decode('latin1')
def png(w,h,rgba):
    raw=b''.join(b'\0'+bytes(rgba[y*w*4:(y+1)*w*4]) for y in range(h))
    ch=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b'')
def sheet(path,name):
    b=open(path,'rb').read(); sw,sh,cx,cy,fr,nc=struct.unpack('<HHhhHH',b[4:16]); iv=struct.unpack('<H',b[18:20])[0]
    step=-(-fr//24) if fr>24 else 1; pick=list(range(0,fr,step)); n=len(pick); W=sw*n; out=bytearray(W*sh*4)
    tab=32+nc*3; d0=tab+fr*8
    for fi,idx in enumerate(pick):
        o,l=struct.unpack('<II',b[tab+idx*8:tab+idx*8+8]); off=d0+o; end=off+l
        fw,fh,ox,oy=struct.unpack('<HHhh',b[off:off+8]); p=off+8; px=0
        while px<fw*fh and p+2<=end:
            c,a=b[p],b[p+1]; p+=2
            if not a: px+=c; continue
            for k in range(c):
                ci=b[p]; p+=1; lx,ly=px%fw,px//fw; px+=1; dx,dy=ox+lx,oy+ly
                if 0<=dx<sw and 0<=dy<sh:
                    q=(dy*W+fi*sw+dx)*4; s=32+min(ci,nc-1)*3; out[q:q+4]=bytes((b[s],b[s+1],b[s+2],a))
    open(os.path.join(OUT,name),'wb').write(png(W,sh,out))
    return {'file':'xoyo/'+name,'w':sw,'h':sh,'cx':cx,'cy':cy,'n':n,'ms':(iv if iv>25 else max(40,iv*55))*step}
def fxpath(rel):
    rel=rel.strip().lstrip('\\').replace('\\','/')
    if rel[:4].lower()=='spr/': rel='spr/'+rel[4:]
    for base in (FX,U):
        for cand in (gbk(rel),rel):
            if os.path.exists(base+cand): return base+cand
    # không phân biệt hoa thường
    d=FX+os.path.dirname(gbk(rel)); bn=gbk(os.path.basename(rel)).lower()
    if os.path.isdir(d):
        for f in os.listdir(d):
            if f.lower()==bn: return d+'/'+f
    return None
d=json.load(open(DATA,encoding='utf8'))
# 1) mặt nạ
NPCS=open(U+'settings/npcs.txt',encoding='gbk',errors='replace').read().splitlines()
for c in d['config']:
    if c['loai']=='mask':
        r=NPCS[c['feature']+1].split('\t'); c['res']=r[11]; c['n']='[Mặt nạ] '+MASKVI[c['id']]
# thẻ / hàng có mặt nạ: thay phần tên Hán bằng tên Việt (giữ phần hạn trong ngoặc)
CF={c['id']:c for c in d['config']}
def tenThe(i):
    ids=i.get('ids') or []
    if ids and all(CF.get(x,{}).get('loai')=='medal' for x in ids):
        suf=' (tới 0 giờ thứ Hai)' if i.get('het')=='Week' else (i['n'][i['n'].rfind(' ('):] if i['n'].endswith(')') else '')
        return ' + '.join('[Huân chương] '+CF[x]['n'] for x in ids)+suf
    if ids and all(CF.get(x,{}).get('loai')=='mask' for x in ids):
        suf=i['n'][i['n'].rfind(' ('):] if i['n'].endswith(')') else ''
        return ' + '.join(CF[x]['n'] for x in ids)+suf
    return None
IT={}
for i in d['items']:
    t=tenThe(i)
    if t: i['n']=t
    IT[i['p']]=i['n']
for lop in d['shop']+d['collect']:
    for m in lop.get('items',[]):
        if m['p'] in IT: m['n']=IT[m['p']]
# 2) vòng sáng
f=[x for x in os.listdir(U+'settings/npcres') if x.encode('latin1').decode('gbk',errors='ignore')=='状态图形对照表.txt'][0]
ST=open(U+'settings/npcres/'+f,encoding='gbk',errors='replace').read().splitlines()
for hl in d['halos']:
    r=ST[hl['feature']+1].split('\t'); p=fxpath(r[1]); pos=(r[3] or 'Head').strip()
    if p: g=sheet(p,f"h_{hl['id']}.png"); g['pos']=pos; hl['gfx']=g
    else: hl['gfx']=None; print('thiếu hình vòng sáng',hl['id'],r[1])
# 3) huân chương
MED=open(U+'_unnamed/txt/0x%08X.txt'%h('settings/transmog/medal.txt'),encoding='gbk',errors='replace').read().splitlines()
hd=MED[0].split('\t'); MR={int(l.split('\t')[0]):dict(zip(hd,l.split('\t')+['']*9)) for l in MED[1:] if l.strip()}
ATTR={1663:[['lifemax_yan_v',1000],['allres_p',2],['block_rate',2],['anti_enhancehit_rate',2]],
 2776:[['anti_block_rate',4],['skill_enhance',20],['sorbdamage_yan_p',10],['anti_sorbdamage_yan_p',10]],
 2777:[['anti_block_rate',3],['skill_enhance',30]],
 2778:[['anti_block_rate',2],['skill_enhance',20],['anti_sorbdamage_yan_p',20]],
 2779:[['anti_block_rate',1],['skill_enhance',30],['anti_sorbdamage_yan_p',10]],
 2780:[['skill_enhance',15],['sorbdamage_yan_p',15],['anti_sorbdamage_yan_p',5]]}
num=lambda x:int(x) if str(x).strip().isdigit() else 0
for c in d['config']:
    if c['loai']!='medal': continue
    m=MR.get(c['feature']); 
    if not m: continue
    c['charm']=num(m['charm']); c['renown']=num(m['renown']); c['bac']=num(m['level']); c['attr']=ATTR.get(num(m['skillid']),[])
    p=fxpath(m['spr'])
    if p: g=sheet(p,f"m_{c['feature']}.png"); g['pos']='Medal'; g['ms']=80; c['gfx']=g  # nhịp gốc 20 (tick) quá chậm khi đổi ra ms — 80 ms/khung
    else: print('thiếu hình huân chương',c['id'],m['spr'])
json.dump(d,open(DATA,'w',encoding='utf8'),ensure_ascii=False)
print('xong', sum(1 for x in d['halos'] if x.get('gfx')),'vòng sáng', sum(1 for c in d['config'] if c.get('gfx')),'huân chương')
