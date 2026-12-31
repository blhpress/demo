"""Rebuild the standalone review file with Python 3. No external dependencies."""
from pathlib import Path
from base64 import b64encode
import json,re
base=Path(__file__).resolve().parent
dst=base.parent/'利华外贸站体验'
dst.mkdir(exist_ok=True)
target=dst/'LIHUA网站演示.html'
def read(name):
    return (base/name).read_text(encoding='utf-8')
def data(f,mime='image/webp'):
    return 'data:'+mime+';base64,'+b64encode(f.read_bytes()).decode()
# Keep paths in local records. Resolve them only while rendering an image.
pool={'assets/'+f.name:data(f) for f in sorted((base/'assets').glob('*.webp'))}
pool.update({'assets/'+f.name:data(f,'image/jpeg') for f in sorted((base/'assets').glob('xl75-*.jpg'))})
def script(m):
    path=m[1]
    s=read(path)
    if path=='js/common.js':
        s=s.replace("L.esc=x=>String(x??'')","L.esc=x=>String((typeof x==='string' && x.startsWith('assets/') ? L.photoURL(x) : x)??'')")
    if path=='js/catalog.js': s=s.replace('img.src=m.images[index]','img.src=L.photoURL(m.images[index])')
    if path=='js/pages.js':
        s=s.replace('photo.src=photos[current][0]','photo.src=L.photoURL(photos[current][0])')
        s=s.replace('.src=L.db.site.aboutImages[b.dataset.zoom]','.src=L.photoURL(L.db.site.aboutImages[b.dataset.zoom])')
    if path=='js/inquiry.js': s=s.replace('src="assets/parts.webp"','src="$'+'{L.photoURL(\'assets/parts.webp\')}"')
    if path=='js/library.js':
        s+='\n/* '+read('assets/Tabler-LICENSE.txt')+' */\n'
        s+='(function(L){const assets='+json.dumps(pool,ensure_ascii=False,separators=(',',':'))+';'
        s+='L.photoURL=p=>Object.hasOwn(assets,p)?assets[p]:p})(window.LH);'
    return '<script>\n'+s.replace('</script',r'<\/script')+'\n</script>'
s=read('index.html')
s=s.replace('assets/mark.svg',data(base/'assets'/'mark.svg','image/svg+xml'))
s=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>\n'+read(m[1])+'\n</style>',s)
s=re.sub(r'<script src="([^"]+)"></script>',script,s)
assert '<script src=' not in s and 'rel="stylesheet"' not in s
target.write_text(s,encoding='utf-8')
for title,page in [('全部页面','demo'),('中文后台','admin')]:
    url=target.name+'#/'+page
    (dst/(title+'.html')).write_text(f'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>{title}</title><a href="{url}">打开{title}</a><script>location.replace("{url}")</script></html>',encoding='utf-8')
print(target.name, target.stat().st_size, len(pool),'images')

