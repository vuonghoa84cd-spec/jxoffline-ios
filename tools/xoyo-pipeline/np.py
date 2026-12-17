import os,sys
def dec(fn):
    for enc in ('latin1','cp1252','cp437','cp850'):
        try:
            s=fn.encode(enc).decode('gbk')
            if '主角' in s or '动作' in s or 'npc' in s.lower(): return s
        except Exception: pass
    return None
if __name__=="__main__":
  for d in sys.argv[1:]:
    m={}
    for f in os.listdir(d):
        n=dec(f)
        if n: m.setdefault(n,[]).append(f)
    for n in sorted(m):
        print(len(open(os.path.join(d,m[n][0]),'rb').read().splitlines()), n)
