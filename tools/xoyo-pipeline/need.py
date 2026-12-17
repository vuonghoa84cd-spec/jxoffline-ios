import os,sys,json,re
exec(open(os.path.expanduser('~/w/cmp.py')).read().split('res={}')[0])
EN=load(X,'男主角躯体.txt')[0]
ROWS_EQ=[199,208,206,219,211,213,221,217,215,223,254]
ph=[l.split('\t') for l in open(os.path.expanduser('~/w/out/unpak XOYO/settings/playerhorse.txt'),encoding='gbk',errors='replace').read().splitlines()[1:] if l.strip()]
ROWS_H=sorted({int(r[1]) for r in ph})
PARTS={'head':('头部',ROWS_EQ),'hair':('发型',ROWS_EQ),'shoulder':('肩膀',ROWS_EQ),'body':('躯体',ROWS_EQ),'lhand':('左手',ROWS_EQ),'rhand':('右手',ROWS_EQ),
 'horsef':('马前',ROWS_H),'horsem':('马中',ROWS_H),'horseb':('马后',ROWS_H),'horsefFx':('马前_effect',ROWS_H),'horsemFx':('马中_effect',ROWS_H),'horsebFx':('马后_effect',ROWS_H)}
out={'m':{},'f':{}}; files=set()
for sx,cn,sub in (('m','男','man'),('f','女','woman')):
  for part,(fn,rows) in PARTS.items():
    h,r=load(X,f'{cn}主角{fn}.txt')
    assert len(h)==len(EN),(fn,len(h))
    for row in rows:
      if row-1>=len(r): continue
      cols=r[row-1]; d={}
      for c in range(1,len(EN)):
        s=(cols[c] if c<len(cols) else '').strip()
        if not s.lower().endswith('.spr'): continue
        s=s.replace('\\','/')
        rel=os.path.normpath(sub+'/'+s).replace('\\','/').lower()
        d[EN[c]]=rel; files.add(rel)
      if d: out[sx].setdefault(part,{})[row]=d
json.dump({'rowsEq':ROWS_EQ,'rowsH':ROWS_H,'map':out},open('need.json','w'))
open('need.txt','w').write('\n'.join(sorted(files)))
print(len(files),'files; horses',len(ROWS_H))
for sx in out: print(sx,{p:len(v) for p,v in out[sx].items()})
