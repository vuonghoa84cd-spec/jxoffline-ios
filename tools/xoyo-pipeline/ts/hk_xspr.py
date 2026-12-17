# Tách SPR nhân vật của 13 bộ Hoàng Kim (need-hk.txt) từ "unpak XOYO.rar" — chạy lại được (bỏ tệp đã có), dừng trước GIOI_HAN giây.
import ctypes,os,sys,time
t0=time.time(); GH=float(sys.argv[3]) if len(sys.argv)>3 else 160
exec(open(os.path.expanduser('~/mnt/JXOFFLINE/tools/xoyo-pipeline/la.py')).read().split('mode,src')[0])
need=set(x for x in open(sys.argv[1]).read().split('\n') if x)
OUT=sys.argv[2]
con=[r for r in need if not os.path.exists(OUT+'/'+r)]
if not con: print("XONG 0 con lai"); sys.exit()
con=set(con)
a=ctypes.c_void_p(L.archive_read_new());L.archive_read_support_filter_all(a);L.archive_read_support_format_all(a)
L.archive_read_open_filename(a,os.path.expanduser("~/mnt/XOYO/unpak XOYO.rar").encode(),1<<20)
e=ctypes.c_void_p();buf=ctypes.create_string_buffer(1<<20);n=0;seen=0;last=''
pre='unpak xoyo/spr/npcres/'
while L.archive_read_next_header(a,ctypes.byref(e))!=1:
    if time.time()-t0>GH: break
    seen+=1
    p=L.archive_entry_pathname(e).decode('utf-8','replace'); pl=p.lower()
    if not pl.startswith(pre): continue
    last=pl; rel=pl[len(pre):]
    if rel in con:
        d=OUT+'/'+rel; os.makedirs(os.path.dirname(d),exist_ok=True)
        with open(d+'.tmp','wb') as fo:
            while True:
                k=L.archive_read_data(a,buf,len(buf))
                if k<=0:break
                fo.write(buf.raw[:k])
        os.replace(d+'.tmp',d); n+=1; con.discard(rel)
print("moi",n,"con",len(con),"da xem",seen,"cuoi",last[-60:],"giay",int(time.time()-t0),flush=True)
