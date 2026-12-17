import os,struct,json,hashlib
from PIL import Image
B=os.path.expanduser('~/w/out/ico/unpak XOYO')
def spr_png(raw):
    assert raw[:4]==b'SPR\0'
    w,h,cx,cy,fr,nc,dirs,iv=struct.unpack('<8H',raw[4:20])
    pal=raw[32:32+nc*3]; off=32+nc*3; base=off+fr*8
    o,l=struct.unpack('<II',raw[off:off+8]); p=base+o
    fw,fh,ox,oy=struct.unpack('<HHhh',raw[p:p+8]); p+=8
    im=Image.new('RGBA',(fw,fh)); px=im.load(); x=y=0
    while y<fh and p<base+o+l:
        n,a=raw[p],raw[p+1]; p+=2
        for i in range(n):
            if a:
                c=raw[p]; p+=1; px[x,y]=(pal[c*3],pal[c*3+1],pal[c*3+2],a)
            x+=1
            if x>=fw: x=0;y+=1
    return im
ic=json.load(open('icons.json')); M={}
out=os.path.expanduser('~/mnt/JXOFFLINE/assets/web/icon/xoyo'); os.makedirs(out,exist_ok=True)
for path in ic:
    # tìm tệp: tên trong rar là GBK đọc như latin1
    rel=path.lstrip('/'); f=os.path.join(B,rel.encode('gbk').decode('latin1'))
    if not os.path.exists(f): f=os.path.join(B,rel)
    if not os.path.exists(f): print('miss',path); continue
    nm=os.path.basename(rel)[:-4]; ascii_nm=nm if nm.isascii() else 'i'+hashlib.md5(nm.encode()).hexdigest()[:8]
    im=spr_png(open(f,'rb').read()); im.save(os.path.join(out,ascii_nm+'.png')); M[path]='xoyo/'+ascii_nm+'.png'
    print(path, im.size, M[path])
json.dump(M,open('iconmap.json','w'),ensure_ascii=False)
