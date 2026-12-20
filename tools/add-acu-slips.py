"""Game adaptation of B-Port: one continuous bank of nine openings.
Approximate siting and occupancy. Not for navigation. See data/ACU-LICENSE.md.
"""
from pathlib import Path
import json,math
base=Path(__file__).resolve().parent.parent
p=base/'data/acu-geo.json'
g=json.loads(p.read_text())
if g.get('layoutVersion')==2:
 # Remove only the previous overlay and preserve all original OSM vertices.
 old=[v for q in g.pop('slips') for v in q['corners']]
 for shape in [g['land'],next(f for f in g['features'] if f.get('name')=='Terminal B-Port')]:
  shape['p']=[v for v in shape['p'] if v not in old]
if not g.get('slips'):
 h=g['dockHeading'];c=math.cos(h);s=math.sin(h)
 def local(p):x,z=p;return [(x+70)*c-(z-100)*s,(x+70)*s+(z-100)*c]
 def world(x,z):return [round(-70+x*c+z*s,2),round(100-x*s+z*c,2)]
 def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 def triangulate(p):
  order=list(range(len(p)));result=[]
  if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1]))<0:order.reverse()
  while len(order)>3:
   for j,b in enumerate(order):
    a,c=order[j-1],order[(j+1)%len(order)]
    if cross(p[a],p[b],p[c])<=1e-6:continue
    if any(min(cross(p[a],p[b],p[k]),cross(p[b],p[c],p[k]),cross(p[c],p[a],p[k]))>=-1e-6 for k in order if k not in (a,b,c)):continue
    result.append([a,b,c]);order.pop(j);break
   else:raise ValueError('Unable to triangulate')
  result.append(order);return result
 # Project one row onto the straight 312 m reach next to InterMoor.
 def find(poly,x,z):return min(range(len(poly)),key=lambda i:math.dist(local(poly[i]),(x,z)))
 a,b=(-28.5,-477.2),(-14,-165.7)
 def shore(z):return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])
 slips=[];cut=[]
 for i in range(1,10):
  z=-458+(i-1)*34;w=25;edge=shore(z);depth=70
  corners=[world(shore(z-w/2),z-w/2),world(edge-depth,z-w/2),world(edge-depth,z+w/2),world(shore(z+w/2),z+w/2)]
  slips.append(dict(id=i,z=z,edge=round(edge,3),back=round(edge-depth,3),width=w,depth=depth,occupied=i in [1,3,7,9],corners=corners))
  cut+=corners
 new=[(a,b,cut)]
 def patch(shape):
  poly=shape['p'][:]
  for a,b,cut in reversed(new):
   i,j=find(poly,*a),find(poly,*b)
   assert i<j and math.dist(local(poly[i]),a)<1 and math.dist(local(poly[j]),b)<1,(i,j)
   poly=poly[:i+1]+cut+poly[j:]
  shape['p']=poly;shape['t']=triangulate(poly)
 patch(g['land'])
 patch(next(f for f in g['features'] if f.get('name')=='Terminal B-Port'))
 g['slips']=slips;g['layoutVersion']=3;g['layoutNote']='Original fictional game layout: nine slips, dimensions/locations/occupancy approximate, not chart data.'
 encoded=json.dumps(g,ensure_ascii=False,separators=(',',':'))
 p.write_text(encoded+'\n')
else:encoded=json.dumps(g,ensure_ascii=False,separators=(',',':'))
(base/'acu-map.js').write_text('/* ODbL 1.0 geographic data: © OpenStreetMap contributors. Original approximate game slip overlay; see data/ACU-LICENSE.md. */\nconst AcuMap='+encoded+';\nif(typeof module!==\'undefined\')module.exports=AcuMap;\n')
print('Slip overlay:',len(g['slips']),'openings; land triangles:',len(g['land']['t']))
