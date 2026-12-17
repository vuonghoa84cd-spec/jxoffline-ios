import sys
def h(p):
    p=p.replace('/','\\').lower()
    if not p.startswith('\\'): p='\\'+p
    uid=0
    for i,ch in enumerate(p.encode('gbk')):
        c=ch-256 if ch>127 else ch
        uid=(((uid+(i+1)*c)&0xFFFFFFFF)%0x8000000B)*0xFFFFFFEF&0xFFFFFFFF
    return (uid^0x12345678)&0xFFFFFFFF
for p in sys.argv[1:]: print("0x%08X"%h(p),p)
