# Hình mặc 3 bộ Tinh Thần (XOYO goldequipres.txt -> dòng npcres). Ra need-hk.json {map:{m|f:{part:{row:{cột:rel}}}}, sets} + need-hk.txt
import json,os,sys
def gb(n): return n.encode('gbk').decode('latin1')
X=sys.argv[1]; I=sys.argv[2]
G=[l.rstrip('\r\n').split('\t') for l in open(I+'/item/004/goldequip.txt',encoding='gbk',errors='replace')]
R={int(r[0]):r[1] for r in (l.rstrip('\r\n').split('\t') for l in open(I+'/item/goldequipres.txt',encoding='gbk',errors='replace')) if r and r[0].isdigit()}
SETS={'pv':(905,3204),'ts':(5379,5608),'nk':(5670,5899),'nd':(6218,6447)}
GRP={7:'helm',2:'armor',0:'weapon',1:'weapon'}
rows={'helm':set(),'armor':set(),'weapon':set()}; item={}
for s,(a,b) in SETS.items():
  for i in range(a,b+1):
    g=GRP.get(int(G[i][2]))
    if g and R.get(i): rr=int(R[i])-1; rows[g].add(rr); item[i]=[g,rr]  # SỬA 13/12: dòng npcres = số bộ phận - 1 (giống build_data.py)
PARTS={'head':('头部','helm'),'hair':('发型','helm'),'shoulder':('肩膀','armor'),'body':('躯体','armor'),'lhand':('左手','armor'),'rhand':('右手','armor'),
 'rweapon':('右手武器','weapon'),'lweapon':('左手武器','weapon'),'rweaponFx':('右手武器_effect','weapon'),'lweaponFx':('左手武器_effect','weapon')}
EN0=[l.rstrip('\r\n').split('\t') for l in open(X+'/'+gb('男主角躯体.txt'),encoding='gbk',errors='replace')][0]  # tên cột tiếng Anh (bảng khác có thể ghi tiêu đề tiếng Trung — cùng thứ tự cột)
out={'m':{},'f':{}}; files=set()
for sx,cn,sub in (('m','男','man'),('f','女','woman')):
  for part,(fn,g) in PARTS.items():
    p=X+'/'+gb(cn+'主角'+fn+'.txt')
    if not os.path.exists(p): print('thieu',part,sx); continue
    t=[l.rstrip('\r\n').split('\t') for l in open(p,encoding='gbk',errors='replace')]; EN=t[0] if t[0][0]=='EqName' else EN0
    assert t[0][0]=='EqName' or len(t[0])==len(EN0),(part,sx,len(t[0]))
    for row in sorted(rows[g]):
      if row>=len(t): continue
      d={}
      for c in range(1,len(EN)):
        s=(t[row][c] if c<len(t[row]) else '').strip()
        if not s.lower().endswith('.spr'): continue
        rel=os.path.normpath(sub+'/'+s.replace('\\','/')).replace('\\','/').lower(); d[EN[c]]=rel; files.add(rel)
      if d: out[sx].setdefault(part,{})[row]=d
json.dump({'rows':{k:sorted(v) for k,v in rows.items()},'item':item,'map':out},open('need-hk2.json','w'))
open('need-hk2.txt','w').write('\n'.join(sorted(files)))
print(len(files),'files',{sx:{p:len(v) for p,v in out[sx].items()} for sx in out})
