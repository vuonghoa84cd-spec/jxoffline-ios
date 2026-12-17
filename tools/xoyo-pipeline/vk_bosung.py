# Bổ sung hình vũ khí 45-48, 53-60 (đao/kiếm ngũ hành, song triền thủ) mà gói ACE thiếu: hình lấy từ XOYO/JX9, đã thu nhỏ 320->240
# (ds.mjs) ở ~/w/vkx/ds/{man,woman}/. Bảng hàng theo bảng npcres XOYO (cùng tên cột động tác với meta.acts). Sao lưu: jxchar.json.bak_vk
import json,os,struct,shutil
H=os.path.expanduser('~/w/')
p='assets/web/jxchar/jxchar.json'; m=json.load(open(p,encoding='utf-8')); F=m['files']; acts=m['acts']
idx={f[0].lower():i+1 for i,f in enumerate(F)}
d=H+'out/unpak XOYO/settings/npcres/'
fn={x.encode('latin1').decode('gbk','replace'):x for x in os.listdir(d)}
SPR='assets/web/jxchar/spr/npcres/'
added=0;chg=0
for sx,cn in [('m','男'),('f','女')]:
  sxd='man' if sx=='m' else 'woman'
  for part,tn in [('rweapon','右手武器'),('lweapon','左手武器')]:
    L=open(d+fn[cn+'主角'+tn+'.txt'],'rb').read().decode('gbk','replace').splitlines(); hdr=L[0].split('\t')
    for r in [45,46,47,48,53,54,55,56,57,58,59,60]:
        row=m['sex'][sx]['rows'][part].get(str(r))
        if not isinstance(row,list): continue
        cells=L[r].split('\t')
        for i,a in enumerate(acts):
            if a not in hdr or hdr.index(a)>=len(cells): continue
            c=cells[hdr.index(a)].strip().lower()
            if not c.endswith('.spr'): continue
            name=sxd+'/'+c[:-4]
            if name not in idx:
                src=H+'vkx/ds/'+sxd+'/'+c
                if not os.path.exists(src): continue
                dst=SPR+name+'.spr'
                if not os.path.exists(dst): shutil.copy(src,dst)
                b=open(dst,'rb').read(); fr=struct.unpack('<H',b[12:14])[0]; dirs=struct.unpack('<H',b[16:18])[0]
                F.append([name,fr,dirs,max(1,fr//max(dirs,1))]); idx[name]=len(F); added+=1
            if row[i]!=idx[name]: row[i]=idx[name]; chg+=1
print('them tep',added,'o doi',chg)
open(p,'w',encoding='utf-8').write(json.dumps(m,ensure_ascii=False,separators=(',',':')))
