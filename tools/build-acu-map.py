"""Build the original simulator's ODbL geographic data snapshot, not a navigation chart.
Usage: python tools/build-acu-map.py map.osm
Input: OpenStreetMap raw XML from https://api.openstreetmap.org/api/0.6/map?bbox=-41.045,-21.905,-40.94,-21.81
Only public geometry/tags used. No user metadata ingested.
"""
import xml.etree.ElementTree as ET,json,math,sys
from pathlib import Path
root=ET.parse(sys.argv[1]).getroot()
nodes={n.attrib['id']:(float(n.attrib['lon']),float(n.attrib['lat'])) for n in root.findall('node')}
tag=lambda el:{t.attrib['k']:t.attrib['v'] for t in el.findall('tag')}
ways=[(w.attrib['id'],tag(w),[nodes.get(n.attrib['ref']) for n in w.findall('nd')]) for w in root.findall('way')]
# Local east-north projection. Choose water-side simulated berth 14 m from a straight mapped quay.
lat0=-21.86330; lon0=-41.017475; mx=111320*math.cos(math.radians(lat0)); mz=110720
heading=math.atan2((-41.0182688+41.016581)*mx,(-21.8620464+21.8645915)*mz)
# Center of exact segment; normal into the water.
bx=(-41.0182688-41.016581)/2; bz=(-21.8620464-21.8645915)/2
center_lon=bx+14*math.cos(heading)/mx;center_lat=bz-14*math.sin(heading)/mz
origin=[center_lon+70/mx,center_lat-100/mz]
def project(p):return [round((p[0]-origin[0])*mx,2),round((p[1]-origin[1])*mz,2)]
def clip(poly,axis,limit,greater):
 out=[]
 if not poly:return out
 def inside(p):return p[axis]>=limit if greater else p[axis]<=limit
 a=poly[-1]
 for b in poly:
  if inside(a)!=inside(b):
   t=(limit-a[axis])/(b[axis]-a[axis]);out.append([a[i]+t*(b[i]-a[i]) for i in range(2)])
  if inside(b):out.append(b)
  a=b
 return out
def area(poly):return sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(poly,poly[1:]+poly[:1]))/2
def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def clean(poly):
 out=[]
 for p in poly:
  p=[round(v,2) for v in p]
  if not out or math.dist(p,out[-1])>.03:out.append(p)
 if len(out)>1 and math.dist(out[0],out[-1])<.03:out.pop()
 change=True
 while change and len(out)>3:
  change=False
  for i,p in enumerate(out):
   a,b=out[i-1],out[(i+1)%len(out)]
   if abs(cross(a,p,b))<.02:
    out.pop(i);change=True;break
 return out
def triangles(poly):
 # ear clipping: original non-convex coastline/harbor edges kept intact
 p=poly; order=list(range(len(p))); result=[]
 if area(p)<0:order.reverse()
 def has(a,b,c,q):
  return min(cross(a,b,q),cross(b,c,q),cross(c,a,q))>=-1e-6
 while len(order)>3:
  found=False
  for j,b in enumerate(order):
   a,c=order[j-1],order[(j+1)%len(order)]
   if cross(p[a],p[b],p[c])<=1e-6:continue
   if any(has(p[a],p[b],p[c],p[k]) for k in order if k not in (a,b,c)):continue
   result.append([a,b,c]);order.pop(j);found=True;break
  if not found:return []
 if len(order)==3:result.append(order)
 return result
def shape(points):
 p=clean(list(map(project,points)));tr=triangles(p) if len(p)>=3 else []
 return {'p':p,'t':tr} if tr else None
# Stitch the open coastline (OSM direction places land at left).
coasts=[p for _,t,p in ways if t.get('natural')=='coastline' and None not in p]
chain=coasts.pop(min(range(len(coasts)),key=lambda i:coasts[i][0][1]))
while coasts:
 i=next((i for i,p in enumerate(coasts) if p[0]==chain[-1]),None)
 if i is None:break
 chain+=coasts.pop(i)[1:]
assert not coasts, 'coastline is incomplete'
west=-41.045;south=-21.905;north=-21.81;east=-40.94
poly=chain+[(min(west-.5,chain[-1][0]-.5),chain[-1][1]),(min(west-.5,chain[0][0]-.5),chain[0][1])]
for axis,limit,g in [(0,west,True),(0,east,False),(1,south,True),(1,north,False)]:poly=clip(poly,axis,limit,g)
land=shape(poly);assert land and len(land['t'])==len(land['p'])-2
features=[];roads=[];buildings=[];marks=[]
for id,t,p in ways:
 if None in p or len(p)<2:continue
 if t.get('natural')=='coastline':continue
 if t.get('highway') and t.get('highway') not in ('footway','path','steps','track','proposed','construction'):
  # preserve only locally mapped line segments; ignore full ways taking us out of snapshot.
  q=[project(a) for a in p if west<=a[0]<=east and south<=a[1]<=north]
  if len(q)>1:roads.append({'p':q,'w':8 if t['highway'] in ('primary','secondary','tertiary') else 4})
 if p[0]!=p[-1] or len(p)<4:continue
 typ=('pier' if t.get('man_made')=='pier' else 'tank' if t.get('man_made')=='storage_tank' else 'port' if t.get('landuse')=='industrial' else t.get('natural') if t.get('natural') in ('sand','wood','wetland','water') else '')
 if 'building' in t and t['building']!='ruins':
  q=shape(p)
  if q:
   h=12 if t['building']=='industrial' else 5
   try:h=max(3,min(40,float(t.get('height',h))))
   except:pass
   buildings.append({**q,'h':h,'type':t['building']})
 elif typ:
  q=shape(p)
  if q:features.append({**q,'type':typ,'name':t.get('name','')})
for n in root.findall('node'):
 t=tag(n);typ=t.get('seamark:type','')
 if typ in ('buoy_lateral','beacon_lateral','light_minor'):
  x,z=project(nodes[n.attrib['id']]); co=t.get('seamark:'+typ+':colour',t.get('seamark:light:colour','white'))
  marks.append({'x':x,'z':z,'type':typ,'colour':co,'name':t.get('seamark:name','')})
out={'origin':origin,'metresPerDegree':[mx,mz],'bounds':[project([west,south]),project([east,north])],'dockHeading':heading,'land':land,'features':features,'roads':roads,'buildings':buildings,'marks':marks,'snapshot':'2026-12-16','source':'© OpenStreetMap contributors (ODbL 1.0), https://www.openstreetmap.org/copyright'}
# Feature lists contain the real, static OSM geometry, so derived database is published under ODbL.
encoded=json.dumps(out,ensure_ascii=False,separators=(',',':'))
Path('data/acu-geo.json').write_text(encoded+'\n')
Path('acu-map.js').write_text('/* ODbL 1.0 geographic data: © OpenStreetMap contributors. See data/ACU-LICENSE.md. */\nconst AcuMap='+encoded+';\nif(typeof module!==\'undefined\')module.exports=AcuMap;\n')
print('land pts',len(land['p']),'features',len(features),'roads',len(roads),'buildings',len(buildings),'marks',len(marks),'dock heading',math.degrees(heading)%360,'origin',origin,'bytes',len(encoded))

# Apply the original schematic game slips after restoring the OSM baseline.
import runpy
runpy.run_path(str(Path(__file__).with_name('add-acu-slips.py')))
