import os,sys,json,re
sys.path.insert(0,os.path.expanduser('~/w'))
from vi import *
exec(open(os.path.expanduser('~/w/h.py')).read().split('for p in')[0])
U=os.path.expanduser('~/w/out/unpak XOYO/_unnamed/txt/'); S=os.path.expanduser('~/w/out/unpak XOYO/settings/')
def tab(path):
    L=open(path,encoding='gbk',errors='replace').read().splitlines()
    hd=L[0].split('\t'); return [dict(zip(hd,l.split('\t')+['']*len(hd))) for l in L[1:] if l.strip()]
def tset(rel): return tab(U+'0x%08X.txt'%h('settings/transmog/'+rel))
num=lambda x: int(x) if str(x).strip().lstrip('-').isdigit() else None
# 1) config
cfg={}
for r in tset('config.txt'):
    i=num(r['ID']); cn=r['Name']
    cfg[i]={'id':i,'cn':cn,'n':vi_name(cn) if cn.startswith('[') else MEDAL.get(cn,cn),'loai':r['Type'],'feature':num(r['Feature']),'charm':num(r['CharmValue']) or 0,'renown':num(r['RenownValue']) or 0}
# part row for equip: goldequipres
gres=[l.split('\t') for l in open(S+'item/goldequipres.txt',encoding='gbk',errors='replace').read().splitlines()]
for c in cfg.values():
    if c['loai']=='equip':
        res=int(gres[c['feature']][1]); c['row']=res-1; c['part']='body' if '[衣服]' in c['cn'] else 'head'; c['look']=5000+c['row']
# 2) items
items={}
for r in tset('item.txt'):
    p=num(r['Particular']); ids=[int(x) for x in r['Transmog'].split('|') if x.strip()]
    items[p]={'p':p,'cn':r['Name'],'n':vi_name(r['Name']),'ids':ids,'het':r['ExpireType'] or '', 'hetV':num(r['ExpireTime']) or 0,'loai':'transmog'}
# horses
horses={}
for r in tab(S+'playerhorse.txt'):
    i=num(r['id']); cn=r['name']
    horses[i]={'id':i,'row':num(r['type']),'look':5000+num(r['type']),'cn':cn,'n':HORSE.get(cn,cn),'hang':TIER.get(r['title'],r['title']),'p':num(r['item_p']),'charm':num(r['charm']) or 0,'renown':num(r['renown']) or 0}
# halos
halos={}
for r in tab(S+'halo/halo.txt'):
    i=num(r['id']); halos[i]={'id':i,'cn':r['name'],'n':HALO.get(r['name'],r['name']),'feature':num(r['feature']),'rank':num(r['rank']) or 0,'charm':num(r['charm']) or 0,'renown':num(r['renown']) or 0,'attr':[r.get('attr%d'%k) for k in range(1,9) if r.get('attr%d'%k)]}
# magicscript rows for cards (name/desc/icon)
ms={}
for r in tab(S+'item/004/magicscript.txt'):
    p=num(r['ParticularType'])
    if p is not None: ms[p]=r
def card(p):
    r=ms.get(p); 
    if not r: return None
    d=re.sub(r'<color[^>]*>|<enter>','\n',r['说明文字']).replace('\n\n','\n').strip()
    return {'cn':r['名称'],'desc_cn':d,'icon':r['动画文件名'].replace('\\','/').lower(),'script':r['脚本名(参数1)']}
# horse cards & others: expiry parse from name
for hr in horses.values():
    pass
def horse_items():
    out={}
    for p,r in ms.items():
        nm=r['名称']
        m=re.match(r'^\[(骏骁|珍骑|稀有|绝尘)易容\](.+?)(\((\d+)天\)|\(限时\))?$',nm)
        if not m: continue
        base=m.group(2); hid=next((h['id'] for h in horses.values() if h['cn']==base),None)
        if hid is None: continue
        d=r['说明文字']; het,hv='',0
        if m.group(4): het,hv='Second',int(m.group(4))*86400
        elif '至2027年1月1日' in d: het,hv='Date',20270101
        elif '4年' in d: het,hv='Second',4*365*86400
        out[p]={'p':p,'cn':nm,'n':vi_name(nm),'ngua':hid,'het':het,'hetV':hv,'loai':'horse'}
    return out
items.update(horse_items())
halo_items={}
for p,r in ms.items():
    m=re.match(r'^\[光环\](.+?)(\((\d+)天\)|\(限时\))?$',r['名称'])
    if not m: continue
    hid=next((x['id'] for x in halos.values() if x['cn']==m.group(1)),None)
    if hid is None: continue
    d=r['说明文字']; het,hv='',0
    if m.group(3): het,hv='Second',int(m.group(3))*86400
    else:
        mm=re.search(r'至.*?(\d{4})年(\d+)月(\d+)日',d)
        if mm: het,hv='Date',int(mm.group(1))*10000+int(mm.group(2))*100+int(mm.group(3))
    halo_items[p]={'p':p,'cn':r['名称'],'n':vi_name(r['名称']),'halo':hid,'het':het,'hetV':hv,'loai':'halo'}
items.update(halo_items)
for p,it in items.items():
    c=card(p)
    if c: it['icon']=c['icon']; it['moTaCn']=c['desc_cn']
# 3) catalogs
def catalog(kind):
    out=[]
    for r in tset(f'catagory_{kind}.txt'):
        C={'cn':r['Class'],'n':CAT.get(r['Class'],r['Class'])}
        def rows(fn):
            L=[]
            for x in tset(f'catagory_{kind}/{fn}'):
                e={'p':num(x['ITEM_PROP']),'cn':x['ITEM_NAME'],'n':vi_name(x['ITEM_NAME']),'w':num(x.get('ITEM_SORT_HEAVY','')) or 99999}
                if kind=='shop':
                    e.update({'gia':num(x['BASE_PRICE']),'giaBan':num(x['REAL_PRICE']) or num(x['BASE_PRICE']),'hien':num(x['SHOW_TIME']),'an':num(x['HIDE_TIME']),'hienNgay':num(x['SHOW_OPEN_DAYS']),'anNgay':num(x['HIDE_OPEN_DAYS']),'gioiHan':x['LIMIT_TYPE'] or '','soLan':num(x['LIMIT_COUNT'])})
                L.append(e)
            L=[e for _,e in sorted(enumerate(L),key=lambda t:(t[1]['w'],t[0]))]; return L
        f=r['ClassFile']
        if f.endswith('.txt'): C['items']=rows(f)
        else:
            if f: C['loai']=f
            secs=[]
            for k in range(1,7):
                s=r.get(f'Section{k}',''); 
                if not s: break
                secs.append({'cn':s,'n':CAT.get(s,s),'items':rows(r[f'SectionFile{k}'])})
            if secs: C['muc']=secs
        out.append(C)
    return out
D={'ban':'XOYO transmog (外装) — trich tu unpak XOYO.rar boi tools/xoyo-pipeline','config':list(cfg.values()),'items':list(items.values()),'horses':list(horses.values()),'halos':list(halos.values()),
   'shop':catalog('shop'),'collect':catalog('collect'),
   'charmLv':[[1,100,50],[30,500,250],[300,1000,500],[1000,10000,5000],[5000,20000,10000],[10000,40000,20000],[20000,60000,30000],[50000,80000,40000],[100000,100000,50000]],
   'renownLv':[[55,4,8,2],[115,6,10,4],[180,8,16,6],[230,10,20,10]],
   'phieu':{'7542':100,'7543':1000,'4744':100,'4745':1000},'gioToiDa':10}
json.dump(D,open(sys.argv[1],'w',encoding='utf-8'),ensure_ascii=False,indent=0)
print({k:len(v) if isinstance(v,list) else v for k,v in D.items() if k!='ban'})
miss=[i['p'] for c in D['shop'] for i in (c.get('items') or [x for m in c.get('muc',[]) for x in m['items']]) if i['p'] not in items]
print('shop P without item def:',miss[:20],len(miss))
