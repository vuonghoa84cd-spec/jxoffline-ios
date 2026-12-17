# Phần 5 hạng mục 7: icon bộ Tinh Thần (XOYO unpak) -> assets/web/icon/item/equip/<thư mục>/<tên>.png (cùng quy ước icon ACE của Node)
import os, sys, glob
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
import struct
def spr_png(raw):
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
src=os.path.expanduser('~/w/tsico/unpak XOYO/spr/item/equip'); dst=os.path.expanduser('~/mnt/JXOFFLINE/assets/web/icon/item/equip')
n=0
for f in glob.glob(src+'/*/*.spr'):
    rel=os.path.relpath(f,src)[:-4]+'.png'; o=os.path.join(dst,rel)
    if os.path.exists(o): continue
    os.makedirs(os.path.dirname(o),exist_ok=True); spr_png(open(f,'rb').read()).save(o); n+=1
print('ghi',n)
