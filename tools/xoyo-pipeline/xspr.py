import ctypes,os,sys
exec(open('la.py').read().split('mode,src')[0])
need=set(open('need.txt').read().split('\n'))
os.makedirs('xspr',exist_ok=True)
a=ctypes.c_void_p(L.archive_read_new());L.archive_read_support_filter_all(a);L.archive_read_support_format_all(a)
L.archive_read_open_filename(a,os.path.expanduser("~/mnt/XOYO/unpak XOYO.rar").encode(),10240)
e=ctypes.c_void_p();buf=ctypes.create_string_buffer(1<<20);n=0
pre='unpak XOYO/spr/npcres/'
while L.archive_read_next_header(a,ctypes.byref(e))!=1:
    p=L.archive_entry_pathname(e).decode('utf-8','replace')
    if not p.lower().startswith(pre.lower()): continue
    rel=p[len(pre):].lower()
    if rel in need and not os.path.exists("xspr/"+rel):
        d='xspr/'+rel; os.makedirs(os.path.dirname(d),exist_ok=True)
        with open(d,'wb') as fo:
            while True:
                k=L.archive_read_data(a,buf,len(buf))
                if k<=0:break
                fo.write(buf.raw[:k])
        n+=1
print("DONE",n,flush=True)
