import os,sys,re,json
sys.path.insert(0,os.path.expanduser('~/w'))
from np import dec
A=os.path.expanduser('~/mnt/ACE_WEB/CLIEN_ACEV5/settings/npcres'); X=os.path.expanduser('~/w/out/unpak XOYO/settings/npcres')
def load(d,name):
    for f in os.listdir(d):
        if dec(f)==name:
            L=open(os.path.join(d,f),'rb').read().decode('gbk','replace').splitlines()
            h=L[0].split('\t'); rows=[l.split('\t') for l in L[1:] if l.strip()]
            return h,rows
    return None,None
def key(h,r):
    # pick a set of spr names over common "Free"/"Normal" columns
    out=[]
    for c in ('FreeStand1','NormalStand1','FreeWalk','NormalWalk','MeleeWStand','FreeRun','NormalRun','FreeAttack'):
        if c in h:
            i=h.index(c)
            if i<len(r) and r[i].strip(): out.append(r[i].strip().lower())
    if not out:
        out=[x.strip().lower() for x in r[1:] if x.strip().lower().endswith('.spr')][:4]
    return tuple(out)
res={}
for sex in ('男','女'):
  for p in ('头部','发型','肩膀','躯体','左手','右手','左手武器','右手武器','马前','马中','马后','披风'):
    n=f'{sex}主角{p}.txt'
    ha,ra=load(A,n); hx,rx=load(X,n)
    if ra is None or rx is None: print(n,'missing',ra is None,rx is None); continue
    ka=[key(ha,r) for r in ra]; kx=[key(hx,r) for r in rx]
    same=sum(1 for i in range(min(len(ka),len(kx))) if ka[i] and ka[i]==kx[i])
    nonempty_a=sum(1 for k in ka if k); nonempty_x=sum(1 for k in kx if k)
    sa=set(k for k in ka if k); sx=set(k for k in kx if k)
    diffidx=[i+1 for i in range(min(len(ka),len(kx))) if ka[i] and ka[i]!=kx[i]][:8]
    print(f"{n}: ACE {len(ra)} (có hình {nonempty_a}) | XOYO {len(rx)} (có hình {nonempty_x}) | cùng mã+cùng hình {same} | ACE⊂XOYO {len(sa&sx)}/{len(sa)} | XOYO mới {len(sx-sa)} | lệch idx {diffidx}")
