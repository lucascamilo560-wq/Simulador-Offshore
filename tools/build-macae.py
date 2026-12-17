"""python tools/build-macae.py map.osm ilhas.osm sul.osm   (Shapely 2.1+)
Download the three snapshots in order from https://api.openstreetmap.org/api/0.6/map?bbox=
-41.803,-22.4,-41.73,-22.34
-41.731,-22.435,-41.635,-22.335
-41.825,-22.435,-41.73,-22.399
Derived database © OpenStreetMap contributors, ODbL 1.0. No personal metadata exported.
"""
import shapely as sh,sys,json,xml.etree.ElementTree as ET
from pathlib import Path
base=json.loads(Path('data/acu-geo.json').read_text())
def xy(x,y):return tuple(round((a-b)*m,2) for a,b,m in zip((x,y),base['origin'],base['metresPerDegree']))
bounds=[xy(-41.803,-22.435),xy(-41.635,-22.34)]
roi=sh.box(*bounds[0],*bounds[1])
ways={}; nodes={}; marks=[]
for path in sys.argv[1:]:
 root=ET.parse(path)
 for n in root.findall('node'):
  pos=xy(float(n.get('lon')),float(n.get('lat')))
  nodes[n.get('id')]=pos
  t={p.get('k'):p.get('v') for p in n.findall('tag')}
  k=t.get('seamark:type')
  if k in ('buoy_lateral','beacon_lateral','light_minor'):marks.append(dict(x=pos[0],z=pos[1],type=k,colour=t.get('seamark:'+k+':colour','white'),name=t.get('seamark:name','')))
 for w in root.findall('way'):
  ways[w.get('id')]=({p.get('k'):p.get('v') for p in w.findall('tag')},[n.get('ref') for n in w.findall('nd')])
def shape(p):
 p=sh.orient_polygons(sh.set_precision(p,0.01))
 ring=list(p.exterior.coords)[:-1]
 index={v:i for i,v in enumerate(ring)}
 return dict(p=ring,t=[[index[v] for v in sh.orient_polygons(t).exterior.coords[:3]] for t in sh.constrained_delaunay_triangles(p).geoms])
coasts={};features=[];buildings=[];roads=[]
for t,ids in ways.values():
 p=[nodes[a] for a in ids]
 k=t.get('man_made')
 if 'highway' in t and t['highway'] in ['trunk','primary','secondary','tertiary','motorway','unclassified']:
  q=sh.LineString(p).simplify(4).intersection(roi)
  for s in sh.get_parts(q):
   if s.length>20:roads.append(dict(p=list(s.coords),w=7))
 if t.get('natural')=='coastline' and ids[0]!=ids[-1]:
  coasts[ids[0]]=ids
  continue
 if k=='breakwater' and ids[0]!=ids[-1]:p=sh.LineString(p).buffer(4,quad_segs=2).exterior.coords[:]
 if len(p)<4 or p[0]!=p[-1]:continue
 ty='island' if t.get('natural')=='coastline' else 'pier' if k in ('pier','breakwater') else 'tank' if k in ('silo','storage_tank') else 'building' if 'building' in t else 'port' if t.get('landuse')=='industrial' else 'sand' if t.get('natural') in ('sand','beach') else ''
 if not ty:continue
 for poly in sh.get_parts(sh.Polygon(p).buffer(0).intersection(roi)):
  if poly.area<10:continue
  v=shape(sh.Polygon(poly.simplify(1.5 if ty=='island' else .5).exterior))
  if ty=='building':
   try:h=min(65,max(4,float(t.get('height',float(t.get('building:levels',2))*3))))
   except ValueError:h=6
   buildings.append(dict(**v,h=h,type=t['building']))
  else:features.append(dict(**v,type=ty,name=t.get('name','')))
first,=set(coasts)-{p[-1] for p in coasts.values()}
chain=coasts.pop(first)
while coasts:chain+=coasts.pop(chain[-1])[1:]
p=[nodes[i] for i in chain]
land=sh.Polygon(p+[(bounds[0][0]-5000,p[-1][1]),(bounds[0][0]-5000,p[0][1])]).buffer(0).intersection(roi).simplify(2)
data=dict(bounds=bounds,land=shape(land),features=features,roads=roads,buildings=buildings,marks=marks,source=base['source'],origin=base['origin'],metresPerDegree=base['metresPerDegree'],snapshot='2026-12-17')
Path('macae-map.js').write_text('/* © OpenStreetMap contributors. ODbL 1.0. See data/ACU-LICENSE.md. */\nconst MacaeMap='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+";\nif(typeof module!=='undefined')module.exports=MacaeMap;\n")
print(len(data['land']['p']),len(features),len(buildings),len(roads),len(marks))
