"""Run from the repository root with Shapely >= 2.1.
python tools/build-coast.py [optional OSM way cache directory]
Keep the two local game harbour contours and connect them with OSM coastline.
Only coordinates from the source ways are retained. See data/ACU-LICENSE.md.
"""
import json, sys, time, urllib.request
from pathlib import Path
from xml.etree import ElementTree as ET
import shapely as sh

cache = Path(sys.argv[1]) if len(sys.argv)>1 else None
def chain(ids):
    points=[]
    for i in ids:
        path=cache and cache/f'{i}.json'
        if path and path.exists():
            line=json.loads(path.read_text())
        else:
            url=f'https://api.openstreetmap.org/api/0.6/way/{i}/full'
            r=ET.fromstring(urllib.request.urlopen(url,timeout=45).read())
            nodes={n.get('id'):[float(n.get('lon')),float(n.get('lat'))] for n in r.findall('node')}
            line=[nodes[n.get('ref')] for n in r.findall('way/nd')]
            time.sleep(1)
        if points and points[-1]!=line[0]:
            raise ValueError(f'Coastline discontinuity at way {i}')
        points.extend(line[1:] if points else line)
    return points

def read(name):
    return json.loads(Path(name).read_text().split('Map=',1)[1].split(';\n',1)[0])
acu=read('acu-map.js')
mac=read('macae-map.js')
def xy(p):
    return [round((v-o)*m,2) for v,o,m in zip(p,acu['origin'],acu['metresPerDegree'])]
def clipped(ids,bounds):
    line=sh.LineString([xy(q) for q in chain(ids)]).intersection(bounds)
    assert line.geom_type=='LineString'
    return [[round(x,2),round(z,2)] for x,z in line.simplify(1.5).coords]

# Remove the western and horizontal closing edges of the old port tiles.
m=mac['land']['p']
a=acu['land']['p']
west=clipped([10938450,10939292,763512717,763512716,763512708,763512706,763512702],
             sh.box(-150000,-100000,m[4][0],0))
middle=clipped([10938263,10938815,746951879,10938919,146995340],
               sh.box(-150000,m[2][1],20000,a[2][1]))
north=clipped([1233916309],sh.box(-20000,a[-1][1],20000,30000))
for left,right in [(west[-1],m[4]),(m[2],middle[0]),(middle[-1],a[2]),(a[-1],north[0])]:
    assert sh.Point(left).distance(sh.Point(right))<5,(left,right)
p=west[:-1]+m[4:]+m[:3]+middle[1:-1]+a[2:]+north[1:]
p.extend([[-122000,p[-1][1]],[-122000,p[0][1]]])
poly=sh.Polygon(p)
assert poly.is_valid and poly.exterior.is_ccw,sh.is_valid_reason(poly)
idx={tuple(q):i for i,q in enumerate(p)}
t=[[idx[v] for v in sh.orient_polygons(f).exterior.coords[:3]]
   for f in sh.constrained_delaunay_triangles(poly).geoms]
assert len(t)==len(p)-2
out=Path('macae-map.js')
prefix=out.read_text().split(';\n',1)[0]
out.write_text(prefix+';\nMacaeMap.coast='+json.dumps(dict(p=p,t=t),separators=(',',':'))+
               ";\nif(typeof module!=='undefined')module.exports=MacaeMap;\n")
print(len(p),'vertices and',len(t),'triangles')
