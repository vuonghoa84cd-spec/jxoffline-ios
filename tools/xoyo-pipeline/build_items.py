# Thẻ ngoại trang XOYO + phiếu Điểm Quà thành vật phẩm Node: assets/data/xoyo-items.json (khóa "xoyo:<P>", dung.loai "xoyoNt" — may-chu/xoyo-ngoaitrang.js)
import json,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
d=json.load(open(os.path.join(R,'assets/data/xoyo-ngoaitrang.json'),encoding='utf8'))
icm=json.load(open(os.path.expanduser('~/w/iconmap.json'),encoding='utf8')) if os.path.exists(os.path.expanduser('~/w/iconmap.json')) else {}
CFG={c['id']:c for c in d['config']}; NG={h['id']:h for h in d['horses']}; HL={h['id']:h for h in d['halos']}
def han(i):
    h,v=i['het'],i['hetV']
    if not h: return 'Vĩnh viễn'
    if h=='Second': return f'{v//86400} ngày' if v%86400==0 else f'{v//3600} giờ'
    if h=='Date': s=str(v); return f'tới 0 giờ ngày {s[6:8]}/{s[4:6]}/{s[0:4]}'
    if h=='Week': return 'tới 0 giờ thứ Hai tới'
    return f'{h} {v}'
out={}
for i in d['items']:
    if i['loai']=='horse': ds=[NG[i['ngua']]]; loai='ngựa'
    elif i['loai']=='halo': ds=[HL[i['halo']]]; loai='vòng sáng'
    else: ds=[CFG[x] for x in i['ids'] if x in CFG]; loai='ngoại trang'
    mi=sum(x.get('charm',0) for x in ds); dv=sum(x.get('renown',0) for x in ds)
    intro=('<enter>Dùng để mở khóa '+loai+' XOYO:<enter><color=yellow>'+'<enter>'.join(x['n'] for x in ds)+'<color>'
           +f'<enter>Thời hạn: <color=green>{han(i)}<color> (hạn không cộng dồn — chỉ thay khi dài hơn)'
           +(f'<enter>Mị Lực +{mi}' if mi else '')+(f'<enter>Danh Vọng +{dv}' if dv else '')
           +'<enter>Mặc ở cửa sổ Ngoại trang › tab XOYO<enter><enter><bclr=pink>Ngoại trang XOYO<bclr>')
    out[f"xoyo:{i['p']}"]={'n':i['n'],'g':6,'d':1,'p':i['p'],'gr':'vp','ktc':1,'stack':1,'ic':icm.get(i.get('icon'),'xoyo/linglongquan.png'),'c':[1,1],'intro':intro,'price':0,'xoyo':1,'dung':{'loai':'xoyoNt','p':i['p']}}
PH={7542:('Linh Lung Dịch Dung Khoán','/spr/item/script/linglongquan.spr'),7543:('Cẩm Tú Dịch Dung Khoán','/spr/item/script/jinxiuquan.spr'),4744:('Linh Lung Khoán','/spr/item/script/linglongquan.spr'),4745:('Cẩm Tú Khoán','/spr/item/script/jinxiuquan.spr')}
for p,v in d['phieu'].items():
    n,ic=PH[int(p)]
    out[f'xoyo:{p}']={'n':n,'g':6,'d':1,'p':int(p),'gr':'vp','ktc':1,'stack':1,'ic':icm.get(ic,'xoyo/linglongquan.png'),'c':[1,1],
      'intro':f'<enter>Phiếu mua ngoại trang ở Nghê Thường Các (tab XOYO).<enter>Nhấp chuột phải: nhận <color=yellow>{v:,} Điểm Quà<color>'.replace(',','.')+'<enter><enter><bclr=pink>Ngoại trang XOYO<bclr>','price':0,'xoyo':1,'dung':{'loai':'xoyoNt','p':int(p)}}
json.dump({'_ghiChu':'Thẻ ngoại trang XOYO + phiếu Điểm Quà (tools/xoyo-pipeline/build_items.py)','items':out},open(os.path.join(R,'assets/data/xoyo-items.json'),'w',encoding='utf8'),ensure_ascii=False)
print(len(out))
