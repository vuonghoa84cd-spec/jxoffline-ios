# Gói NPC bổ sung cho mặt nạ hóa thân XOYO: assets/web/npc/npc-xoyo.json (định dạng như npc.json — src/npc/npc-pack.js ghép thêm)
# Hình: assets/web/npc/spr/npcres/xoyo/boss/* (đã thu nhỏ 320 -> 240 bằng ds.mjs). Bảng: 普通npc资源.txt / 普通npc资源信息.txt của XOYO
import os,json,struct,glob,hashlib
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); NPC=os.path.join(R,'assets/web/npc')
S=os.path.expanduser('~/w/out/unpak XOYO/settings/npcres/')
def tab(nm):
    f=[x for x in os.listdir(S) if x.encode('latin1').decode('gbk',errors='ignore')==nm][0]
    return {l.split('\t')[0]:l.split('\t') for l in open(S+f,encoding='gbk',errors='replace').read().splitlines()[1:]}
RES,INF=tab('普通npc资源.txt'),tab('普通npc资源信息.txt')
ACTS=['fightStand','stand1','stand2','fightWalk','walk','fightRun','run','hurt','die','attack1','attack2','magic','sit','jump']
def info(p):
    b=open(p,'rb').read(); w,h,cx,cy,fr,nc,dirs,iv=struct.unpack('<8H',b[4:20]); off=32+nc*3; d0=off+fr*8
    x0=y0=9999; x1=y1=-9999
    for i in range(fr):
        o,l=struct.unpack('<II',b[off+i*8:off+i*8+8]); fw,fh,ox,oy=struct.unpack('<HHhh',b[d0+o:d0+o+8])
        if fw and fh: x0=min(x0,ox);y0=min(y0,oy);x1=max(x1,ox+fw);y1=max(y1,oy+fh)
    return {'w':w,'h':h,'cx':cx,'cy':cy,'frames':fr,'dirs':dirs,'interval':iv,'per':fr//max(1,dirs),'extra':0,'bbox':[x0,y0,x1,y1],'anchor':[120,151.5],'anchorRule':'chân nhân vật','bytes':len(b),'md5':hashlib.md5(b).hexdigest(),'src':'xoyo'}
types={};files={}
for d in sorted(glob.glob(NPC+'/spr/npcres/xoyo/boss/*')):
    k=os.path.basename(d); r=RES[k]; inf=INF[k]; acts={}
    for i,a in enumerate(ACTS):
        fn=r[i+1].strip(); p=f'spr/npcres/xoyo/boss/{k}/{fn}'
        if not fn or not os.path.exists(os.path.join(NPC,p)): continue
        if p not in files: files[p]={'path':p,**info(os.path.join(NPC,p))}
        iv=int((inf[i+1].split(',')+['1','1','1'])[2] or 1)
        acts[a]={'file':p,'ms':iv}
    types[k]={'dir':f'spr/npcres/xoyo/boss/{k}','kind':'NormalNpc','acts':acts,'xoyo':1}
json.dump({'format':'vl-npc-xoyo','version':1,'types':types,'files':files},open(os.path.join(NPC,'npc-xoyo.json'),'w'),ensure_ascii=False)
print(len(types),'types',len(files),'files')
