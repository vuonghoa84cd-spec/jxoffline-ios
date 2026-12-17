import ctypes, sys, os, re
L=ctypes.CDLL("libarchive.so.13")
L.archive_read_new.restype=ctypes.c_void_p
L.archive_entry_pathname_w.restype=ctypes.c_wchar_p
L.archive_entry_pathname.restype=ctypes.c_char_p
L.archive_entry_size.restype=ctypes.c_int64
L.archive_error_string.restype=ctypes.c_char_p
for f in ["archive_read_support_filter_all","archive_read_support_format_all","archive_read_next_header","archive_read_data_skip","archive_read_open_filename","archive_entry_pathname","archive_entry_size","archive_read_data","archive_error_string","archive_read_free","archive_entry_pathname_w"]:
    getattr(L,f).argtypes=None
mode,src,pat,out=sys.argv[1],sys.argv[2],sys.argv[3],(sys.argv[4] if len(sys.argv)>4 else None)
rx=re.compile(pat,re.I)
a=ctypes.c_void_p(L.archive_read_new())
L.archive_read_support_filter_all(a);L.archive_read_support_format_all(a)
if L.archive_read_open_filename(a,src.encode(),10240)!=0: print("open err",L.archive_error_string(a));sys.exit()
e=ctypes.c_void_p();n=0;buf=ctypes.create_string_buffer(1<<20)
while True:
    r=L.archive_read_next_header(a,ctypes.byref(e))
    if r==1: break
    if r<0 and r!=-20: print("err",r,L.archive_error_string(a));break
    p=L.archive_entry_pathname(e).decode('utf-8','replace');n+=1
    if rx.search(p):
        sz=L.archive_entry_size(e)
        if p.endswith("/") or (mode!="list" and sz==0 and "." not in p.split("/")[-1]): continue
        if mode=="list": print(sz,p)
        else:
            d=os.path.join(out,p.replace('\\','/'));os.makedirs(os.path.dirname(d),exist_ok=True)
            with open(d,'wb') as fo:
                while True:
                    k=L.archive_read_data(a,buf,len(buf))
                    if k<=0: break
                    fo.write(buf.raw[:k])
            print("x",sz,p)
print("entries",n,file=sys.stderr)
