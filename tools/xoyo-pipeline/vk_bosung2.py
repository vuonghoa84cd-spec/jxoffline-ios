# Rà soát ngoại trang 13/12: bổ sung hình còn thiếu của gói Node (jxchar.json) từ bảng npcres XOYO đầy đủ, chỉ dùng hình đã có
# (gói Node hoặc spr/npcres/xoyo/ đã thu nhỏ 240). Không đè ô đã có hình thật. Sao lưu: jxchar.json.bak_ntfix
#  - vũ khí 49–52 (Côn/Thương Kim-Hỏa), 61 (Song Chùy Kim), 62 (Song Đao Thủy): trước chỉ có hình tay không -> jx-char.js phải
#    mượn hình 41/44 (sai loại: Thương thành Côn, Song Đao thành Song Chùy)
#  - hiệu ứng sáng vũ khí nam 45–62 (bản Node chỉ có của nữ), hiệu ứng tay trái song triền thủ / song chùy / song đao
#  - tay trái áo nam 47–54 (thiếu -> trước bị vẽ tay áo khác)
import os,json,struct,shutil
R=os.path.expanduser('~/mnt/JXOFFLINE/'); J=R+'assets/web/jxchar/'; XD=J+'spr/npcres/xoyo/'
NP=os.path.expanduser('~/xs2/xs/npcres/')
def gbn(n): return n.encode('gbk').decode('latin1')
p=J+'jxchar.json'
if not os.path.exists(p+'.bak_ntfix'): shutil.copy(p,p+'.bak_ntfix')
m=json.load(open(p+'.bak_ntfix',encoding='utf-8')); F=m['files']; acts=m['acts']
idx={f[0].lower():i+1 for i,f in enumerate(F)}
LS={d:set(os.listdir(XD+d)) for d in ('man','woman')}
def fidx(rel):  # rel 'man/ma_rw_045_st01.spr'
    n=rel[:-4]
    if n in idx: return idx[n]
    d,f=rel.split('/',1)
    if f in LS[d]:
        b=open(XD+rel,'rb').read(18); fr=struct.unpack('<H',b[12:14])[0]; dirs=struct.unpack('<H',b[16:18])[0] or 1
        if dirs==1 and fr>=8 and fr%8==0: dirs=8
        F.append(['xoyo/'+n,fr,dirs,max(1,fr//dirs)]); idx[n]=len(F); idx['xoyo/'+n]=len(F); return len(F)
    return 0
TB={'rweapon':'右手武器','lweapon':'左手武器','rweaponFx':'右手武器_effect','lweaponFx':'左手武器_effect','lhand':'左手'}
JOB={'rweapon':[49,50,51,52,61,62],'lweapon':[49,50,51,52,61,62],'rweaponFx':list(range(45,63)),'lweaponFx':[45,46,47,48,61,62]}
thong={}
EN0=open(NP+gbn('男主角躯体.txt'),encoding='gbk',errors='replace').readline().rstrip('\r\n').split('\t')
for sx,cn,sd in (('m','男','man'),('f','女','woman')):
    S=m['sex'][sx]; jobs=dict(JOB)
    if sx=='m': jobs['lhand']=list(range(47,55))
    for part,rows in jobs.items():
        L=open(NP+gbn(cn+'主角'+TB[part]+'.txt'),encoding='gbk',errors='replace').read().splitlines(); h=L[0].split('\t')
        if h[0]!='EqName': h=EN0  # bảng ghi tiêu đề tiếng Trung — cùng thứ tự cột với bảng thân
        rm=S['rows'].setdefault(part,{})
        for r in rows:
            cells=L[r].split('\t'); cu=rm.get(str(r)); moi=cu is None; arr=list(cu) if cu else [0]*len(acts); doi=0
            for i,a in enumerate(acts):
                if a not in h: continue
                c=(cells[h.index(a)] if h.index(a)<len(cells) else '').strip().lower().replace('\\','/')
                if not c.endswith('.spr'): continue
                k=fidx(sd+'/'+c)
                if not k: continue
                old=arr[i]
                if old and '_000_' not in F[old-1][0]: continue   # ô đã có hình thật
                if old and '_000_' in c: continue
                if old!=k: arr[i]=k; doi+=1
            if doi and (not moi or sum(1 for v in arr if v and '_000_' not in F[v-1][0])>=5):
                rm[str(r)]=arr; thong[(sx,part,r)]=('mới' if moi else 'bổ sung',doi)
                if part.endswith('Fx') and 'ChangeColor' in h:
                    cc=cells[h.index('ChangeColor')].strip()
                    if cc.startswith('0x'): S.setdefault('fxColor',{}).setdefault(part,{}).setdefault(str(r),int(cc,16))
                sk=S.get('skipped',{}).get(part)
                if sk and r in sk: sk.remove(r)
json.dump(m,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
for k,v in sorted(thong.items()): print(k,v)
print('tep',len(F))
