"""Convert the Bursa OSM XML extract to the game street graph. See README for bounds and license."""
import sys,json,re
import xml.etree.ElementTree as ET,collections,math
root=ET.parse(sys.argv[1]).getroot()
def tags(e):return {t.get('k'):t.get('v') for t in e.findall('tag')}
def point(n):return (round((float(n.get('lon'))-34.803)*94380,1),round((32.086-float(n.get('lat')))*110890,1))
nodes={n.get('id'):point(n) for n in root.findall('node')}
ways=[(w.get('id'),tags(w),[n.get('ref') for n in w.findall('nd')]) for w in root.findall('way')]
def name(t):return t.get('name:he') or t.get('name','')
import networkx as nx, shapely as sh
from shapely.geometry import Polygon,LineString,Point,box
zone=Polygon([(-347,415),(-343,175),(-290,56),(-255,-100),(-180,-440),(135,-461),(330,-206),(285,285),(190,398),(-12,429)])
G=nx.DiGraph()
for i,t,ps in ways:
 typ=t.get('highway')
 if typ not in 'residential primary primary_link secondary secondary_link tertiary tertiary_link unclassified living_street'.split() or t.get('access') in ('private','no') or t.get('tunnel')=='yes':continue
 oneway=t.get('oneway','yes' if t.get('junction')=='roundabout' else 'no')
 if oneway=='-1':ps=ps[::-1]
 for u,v in zip(ps,ps[1:]):
  if not all(zone.contains(Point(nodes[p])) for p in (u,v)):continue
  data=dict(label=name(t),width=t.get('lanes',''),one=oneway!='no',typ=typ,way=i,dist=math.dist(nodes[u],nodes[v]))
  G.add_edge(u,v,**data)
  if not data['one']:G.add_edge(v,u,**data)
scc=sorted(nx.strongly_connected_components(G),key=len,reverse=True)
H=G.subgraph(scc[0]).copy()
from shapely.ops import unary_union
from shapely.geometry.polygon import orient
# Restriction relations at junctions refer to incoming and outgoing OSM ways.
turns={}
for r in root.findall('relation'):
 t=tags(r)
 if t.get('type')!='restriction' or not t.get('restriction'):continue
 m={v.get('role'):v.get('ref') for v in r.findall('member')}
 if m.get('via') in H:turns.setdefault((m['via'],m['from']),[]).append((m['to'],t['restriction']))
R=nx.DiGraph()
for u,v,d in H.edges(data=True):
 for _,w,f in H.out_edges(v,data=True):
  if w==u and len(H[v])>1:continue
  if any((f['way']==to)!=rule.startswith('only_') for to,rule in turns.get((v,d['way']),[])):continue
  R.add_edge((u,v),(v,w),weight=f['dist'])
core=max(nx.strongly_connected_components(R),key=len)
R=R.subgraph(core).copy()
edges=sorted(core)
N=sorted({u for u,v in edges})
idx={e:i for i,e in enumerate(edges)}
ni={n:i for i,n in enumerate(N)}
def lanes(d):
 try:return min(4,int(d['width']))
 except:return 2 if not d['one'] or d['typ'] in ['primary','secondary'] else 1
def radius(d):
 return max(3.35 if d['one'] else 4.25,1.63*lanes(d)+.5)
roads=[];segments=[];labels=[]
for u,v in edges:
 d=H[u][v];w=radius(d)
 roads.append([ni[u],ni[v],d['label'],w,lanes(d),int(d['one']),[idx[n] for n in R[u,v]]])
 if (v,u) in core and v<u:continue
 segments.append(LineString([nodes[u],nodes[v]]).buffer(w,quad_segs=5))
surface=unary_union(segments).simplify(.19)
def unpack(g):return [[round(x,1),round(y,1)] for x,y in list(g.coords)[:-1]]
def polys(g):return [g] if g.geom_type=='Polygon' else [p for p in g.geoms if p.geom_type=='Polygon']
curbs=[]
for p in polys(surface):
 p=orient(p)
 curbs.extend([unpack(p.exterior)]+[unpack(h) for h in p.interiors if Polygon(h).area>1])
def num(val,default=0):
 try:return float(re.search(r'[0-9.]+',str(val)).group())
 except:return default
blocks=[];parks=[];used=[]
extent=surface.buffer(165)
clear=surface.buffer(1.15)
for i,t,ps in ways:
 if len(ps)<4 or ps[0]!=ps[-1]:continue
 building='building' in t and t['building'] not in ['roof','no','construction']
 if not building and t.get('leisure') not in ('park','garden') and t.get('landuse')!='grass' and t.get('natural')!='water':continue
 p=Polygon([nodes[n] for n in ps]).buffer(0)
 if not p.intersects(extent) or p.area<28:continue
 height=num(t.get('height')) or num(t.get('building:levels'))*3.45 or (62 if 'מגדל' in name(t) else 12+int(i)%6*3)
 if name(t)=='מגדל משה אביב':height=235
 for q in polys(p.difference(clear).simplify(1.1)):
  if q.area<24:continue
  geom=unpack(orient(q).exterior)
  if building:
   blocks.append([geom,round(height),name(t),int(i)%10])
   used.append(q)
  else:parks.append([geom,int(t.get('natural')=='water')])
props=[];marks={}
for n in root.findall('node'):
 u=n.get('id');t=tags(n)
 if u in ni and t.get('highway') in ['crossing','traffic_signals']:marks[ni[u]]=int(t['highway']=='traffic_signals')
 if t.get('natural')=='tree' and surface.distance(Point(nodes[u]))<25 and not clear.contains(Point(nodes[u])):props.append(nodes[u])
occupied=unary_union(used).buffer(.75)
sh.prepare(occupied)
for p in polys(surface.buffer(1.85)):
 for ring in [p.exterior,*p.interiors]:
  for s in range(7,int(ring.length),16):
   pt=ring.interpolate(s)
   if not occupied.contains(pt) and all(math.dist((pt.x,pt.y),q)>5 for q in props):props.append([round(pt.x,1),round(pt.y,1)])
print(len(edges),len(N),len(blocks),len(props),len(marks),len(curbs),surface.area)
def find(x,z,street):
 return min([e for e in edges if H[e[0]][e[1]]['label']==street],key=lambda e:math.dist(nodes[e[1]],(x,z)))
start=find(-76,-25,'היצירה')
goals=[find(37,274,'אבא הלל'),find(-80,336,"זאב ז'בוטינסקי"),find(-99,162,'תובל')]
import itertools
for dest in goals:
 path=nx.shortest_path(R,start,dest,weight='weight')
 print(idx[dest],nodes[dest[1]],[(label,round(sum(H[u][v]['dist'] for u,v in group))) for label,group in itertools.groupby(path,lambda e:H[e[0]][e[1]]['label'])])
print(start,idx[start],nodes[start[0]],nodes[start[1]])
backdrop=[]
for i,t,ps in ways:
 typ=t.get('highway')
 kind='rail' if t.get('railway')=='rail' else 'motorway' if typ in ['motorway','motorway_link','trunk'] else 'road' if typ in 'residential primary primary_link secondary secondary_link tertiary tertiary_link living_street unclassified'.split() else None
 if kind and len(ps)>1:
  path=LineString([nodes[p] for p in ps]).simplify(.75)
  backdrop.append([kind,[list(p) for p in path.coords]])
data=dict(backdrop=backdrop,points=[nodes[n] for n in N],roads=roads,curbs=curbs,blocks=blocks,parks=parks,props=props,marks=marks,start=idx[start],goals=list(map(idx.get,goals)))
with open('dist/district.js','w') as f:
 f.write('// Map data © OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright\nconst district=')
 json.dump(data,f,ensure_ascii=False,separators=(',',':'))
