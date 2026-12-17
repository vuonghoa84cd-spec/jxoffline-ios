import os,sys,json,struct,shutil
exec(open(os.path.expanduser('~/w/cmp.py')).read().split('res={}')[0])
N=json.load(open('need.json')); EN=load(X,'男主角躯体.txt')[0]
J=os.path.expanduser('~/mnt/JXOFFLINE/assets/web/jxchar')
acts=json.load(open(J+'/jxchar.json'))['acts']; ai={a:i for i,a in enumerate(acts)}
OFF=5000
files=[]; fidx={}
def fi(rel):
    if rel in fidx: return fidx[rel]
    p='xds/'+rel
    if not os.path.exists(p): return 0
    b=open(p,'rb').read()
    if len(b)<32 or b[:4]!=b'SPR\0': return 0
    w,fr,dirs=struct.unpack('<H',b[4:6])[0],struct.unpack('<H',b[12:14])[0],struct.unpack('<H',b[16:18])[0] or 1
    if dirs==1 and fr>=8 and fr%8==0: dirs=8
    name='xoyo/'+rel[:-4]
    dst=J+'/spr/npcres/'+name+'.spr'; os.makedirs(os.path.dirname(dst),exist_ok=True)
    pass
    e=[name,fr,dirs,max(1,fr//dirs)]
    if name.endswith('horse_effect_a'): e+= [51,87,0.75]  # khung 100x110 như gói Node (neo 51,87, vẽ 0,75)
    files.append(e); fidx[rel]=len(files); return len(files)
pack={'format':'vl-jxchar-xoyo','version':1,'idOffset':OFF,'note':'Goi hinh ngoai trang XOYO (thu nho 320->240). Ma = 5000 + dong bang npcres XOYO. File index tinh tu 1 trong goi nay.','files':files,'sex':{}}
for sx in ('m','f'):
    rows={}
    for part,m in N['map'][sx].items():
        for row,d in m.items():
            arr=[0]*len(acts); hit=0
            for col,rel in d.items():
                if col in ai:
                    k=fi(rel)
                    if k: arr[ai[col]]=k; hit+=1
            if hit: rows.setdefault(part,{})[str(OFF+int(row))]=arr
    pack['sex'][sx]={'rows':rows}
json.dump(pack,open(J+'/jxchar-xoyo.json','w'),separators=(',',':'))
print('files',len(files),{sx:{p:len(v) for p,v in pack['sex'][sx]['rows'].items()} for sx in pack['sex']})
