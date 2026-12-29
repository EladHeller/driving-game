const html=require('fs').readFileSync('dist/index.html','utf8')
const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1])
require('node:assert/strict')(scripts.length>=9&&scripts.every(s=>s.endsWith('?v=patrol-5')))
// Exercise the actual steering and braking logic on all three routes, with rendering stubbed out.
const fs=require('fs'),vm=require('vm')
let el=new Proxy({style:{},classList:{toggle(){}},getContext(){return el}},{get:(t,k)=>k in t?t[k]:()=>el})
let env={assert:require('node:assert/strict'),console,innerWidth:1280,innerHeight:800,devicePixelRatio:1,document:{getElementById:()=>el,querySelectorAll:()=>[],createElement:()=>el},onblur:null,onresize:null,onkeydown:null,onkeyup:null,requestAnimationFrame(){},window:{}}
vm.runInNewContext(['fleet','district','roads','architecture','district-art','traffic','pursuit','game'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;\n').split('const openingTip')[0]+`
assert.equal(new Set(district.blocks.map(b=>architecture(...b).site).filter(Boolean)).size,12)
assert(walls.every(w=>Number.isFinite(w.height)&&w.height>0&&w.style))
assert(bays.length>40)
console.log("Street details",rails.length,plantings.length,bays.length)
assert(sidewalk(busStop.x,busStop.z,3.1)&&outsideBuildings(busStop.x,busStop.z,3.1))
for(const [u,b] of forkLights)assert(sidewalk(u,b,.35))
for(const {x,z,span} of crossings)for(const s of [-span,span]){
 assert(sidewalk(x,z+s,.6)&&outsideBuildings(x,z+s,.6))
}
for(const name of new Set(edges.map(e=>e.name))){
 if(name&&!name.startsWith('כיכר'))assert(streets[name],name)
}
assert(forkLights.some(([u,b])=>u< -250&&b>100))
for(const name of Object.keys(parking))assert(bays.some(o=>o.e.name===name),name)
for(const {x,z,dx,dz} of rails)for(const t of [-1,0,1])assert(sidewalk(x+t*dx,z+t*dz,.08))
for(const [x,z] of plantings)assert(sidewalk(x,z,.15))
for(const [name,profile] of Object.entries(towerProfiles)){
 const podium=buildings.find(b=>b.label===name)
 const upper=walls.filter(w=>w.label===name&&w.bottom)
 assert.equal(upper.length,profile.outline.length)
 assert(upper.every(w=>w.height===profile.top&&w.bottom===podium.height))
}
for(const [u,b,,r] of squares)assert(sidewalk(u,b,r))
for(const [u,b] of stationEntrances){
 for(let offset=-6;offset<=6;offset++)assert(sidewalk(u+offset,b,2.1))
 for(const obj of [...lights,...signals,...furniture,...bollards])
  assert(abs(obj.x-u)>6||abs(obj.z-b)>2)
}
assert(titles.every(name=>mapPlaces.some(p=>p[2]===name)))
large=true;draw()
const anchored=centerX+100/mapScale
zoomBy(2,100,0)
assert(abs(centerX+100/mapScale-anchored)<.001)
zoomBy(.5);large=false
assert.equal(loc.e.name,'ביאליק')
assert.equal(phase(edges[5]),0)
assert.equal(phase(edges[221]),2)
assert.equal(signals.length,edges.filter(e=>e.signal).length)
assert(signals.length>0&&lights.length>0&&bollards.length>0)
function onAsphalt(u,b){
 let inside=false
 for(const ring of district.curbs){
  let [l,d]=ring.at(-1)
  for(const [p,q] of ring){
   if((q>b)!==(d>b)&&u<(l-p)*(b-q)/(d-q)+p)inside=!inside
   l=p;d=q
  }
 }
 return inside
}
for(const [objects,radius] of [[signals,.5],[lights,.48],[bollards,.36],[furniture,1.19]]){
 for(const item of objects){
  const {x,z}=item
  assert(sidewalk(x,z,radius))
  // Independently sample the actual even-odd asphalt mask at the base.
  for(let i=0;i<9;i++){
   const u=x+cos(i*PI/4)*(i===8?0:radius-.01),b=z+sin(i*PI/4)*(i===8?0:radius-.01)
   assert(!onAsphalt(u,b),'Street furniture intersects the asphalt')
  }
 }
}
console.log('Sidewalk bases checked',signals.length,lights.length,bollards.length,furniture.length)
assert.equal(elevation('home',15,11,0),undefined)
for(const key of ['facades','entrances','canopies'])prepareSheet(key,{})
assert.equal(materials.trees.length,4)
assert(elevation('home',15,11,0))
groundPlan()
const art=streetArt(),groups=streetGeometry(art)
for(const key of ['old','home','office','glass','porch','cafe','lobby','service'])assert(art.tiles[art.panels[key]])
assert(art.tiles.length<=256)
// Each planting has one immutable pose and a single mesh at all distances.
const treeModels=[...art.treeModels.values()]
assert(treeModels.length>=3&&treeModels.length<=8)
assert(treeModels.reduce((n,m)=>n+m.placements.length,0)>=props.length+plantings.length)
for(const mesh of treeModels){
 assert(mesh.tree&&groups.includes(mesh))
 for(const [u,b,rx,rz] of mesh.placements){
  assert(Number.isFinite(u+b+rx+rz))
  assert(hypot(rx,rz)>.1&&hypot(rx,rz)<2)
 }
 const layers=new Set(),xs=new Set(),zs=new Set()
 for(let i=0;i<mesh.used;i+=24){
  layers.add(mesh.bytes[i+22])
  xs.add(mesh.pos[i/4]);zs.add(mesh.pos[i/4+2])
 }
 assert.deepEqual([...layers],[12,13])
 assert(xs.size>200&&zs.size>200)
}
let bytes=0
for(const g of groups){
 assert(g.used>0&&g.used%96===0)
 bytes+=g.used*1.25 // 4 vertices of 24 bytes and six uint32 indices per quad
 for(let i=0;i<g.used;i+=24){
  for(let j=0;j<3;j++)assert(Number.isFinite(g.pos[i/4+j]))
  const kind=g.bytes[i+22],layer=g.bytes[i+23]
  if(kind>=2&&kind<=5)assert(layer<art.tiles.length)
 }
}
console.log('City geometry',bytes,'bytes in',groups.length,'batches')
assert(bytes<32*1024*1024)
streetView=()=>{}
for(let i=0;i<60;i++)adaptResolution(16)
assert.equal(renderScale,1)
samples=0
for(let i=0;i<12;i++)adaptResolution(160)
assert.equal(renderScale,.625)
assert(!lightMode)
for(let i=0;i<12;i++)adaptResolution(160)
assert.equal(renderScale,.5)
for(let i=0;i<240;i++)adaptResolution(160)
assert(!lightMode)
assert.equal(renderScale,.5)
streetView=null;lightMode=false;renderScale=1
for(const bay of bays){
 const {e,x,z,type}=bay
 const w=specs[type][1]/2,h=specs[type][3]/2
 for(const s of [-h,0,h])for(const t of [-w,w]){
  const u=x+s*sin(bay.a)+t*cos(bay.a),b=z-s*cos(bay.a)+t*sin(bay.a)
  assert(outsideBuildings(u,b,.01))
  assert(!onAsphalt(u,b),e.name)
 }
 const lateral=Math.abs((z-e.z)*e.dx-(x-e.x)*e.dz)
 assert(lateral-specs[type][bay.along?1:3]/2>e.r,'Parking intrudes into driving lane')
}
for(let i=0;i<3;i++){
 restart(i);cars=[];running=true;won=false
 let r=network.route(loc,missions[i]),last=0,point=0
 for(let j=0;j<6500&&running;j++){
  while(point<r.path.length-1&&hypot(x-r.path[point][0],z-r.path[point][1])<4)point++
  let [u,b]=r.path[point],diff=wrap(Math.atan2(u-x,z-b)-a),dist=hypot(x-goal[0],z-goal[1])
  keys={ArrowUp:v<4&&dist>3.5,ArrowDown:dist<=3.5,ArrowLeft:diff<-.04,ArrowRight:diff>.04}
  tick(.05)
  assert(time>notice,'Vehicle left the drivable area')
  if(nav&&j%3===0){let d=network.route(loc,missions[i]).dist;if(last)assert(d<last+40,'Unexpected reroute');last=d}
 }
 assert(won);console.log('Completed',titles[i])
}
// Continuous steering with no road-heading correction on release.
restart(0)
a+=.12;const freeHeading=a
v=5;drivePlayer(.05);assert.equal(a,freeHeading)
keys={ArrowRight:true}
for(let j=0;j<5;j++)drivePlayer(.05)
assert(a>freeHeading)
restart(0);gear=-1;v=-2
const beforeReverse=a
keys={ArrowRight:true}
for(let j=0;j<5;j++)drivePlayer(.05)
assert(a<beforeReverse)
restart(0);v=16;keys={ArrowRight:true}
for(let j=0;j<9;j++)drivePlayer(.05)
assert(steer>0&&steer<.09)
restart(0);v=6;keys={ArrowDown:true}
drivePlayer(.05);assert(v>5.7&&v<6)
for(let j=0;j<24;j++)drivePlayer(.05)
assert.equal(v,0)

// The gap between two lane buffers here is over ten metres from a curb.
restart(-1);cars=[]
x=251;z=-128;a=PI/2;v=6;loc=match(x,z,a)
assert(match(254,-128,a).clear<.91)
keys={ArrowUp:true}
for(let j=0;j<60;j++)drivePlayer(.016)
assert(x>257&&v>6&&notice===0)

// Exercise the straight HaYetsira curb with a glancing approach, then a
// perpendicular impact and recovery in either direction using forward gear.
const testCurb=kerbs.reduce((p,q)=>p.len>q.len?p:q)
const clearance=()=>(z-testCurb.z)*testCurb.dx-(x-testCurb.x)*testCurb.dz
function approach(angle){
 restart(-1);cars=[]
 ;[x,z]=at(testCurb,60,1.3)
 a=Math.atan2(testCurb.dx,-testCurb.dz)-angle
 v=8;loc=match(x,z,a);keys={ArrowUp:true}
}
function advance(frames){
 for(let j=0;j<frames;j++){
  time+=.016;drivePlayer(.016)
  assert(clearance()>=.90999)
 }
}
approach(.18)
advance(30)
assert(v>6&&clearance()<1.1)
for(const key of ['ArrowRight','ArrowLeft']){
 approach(PI/2)
 advance(25)
 assert(v<1&&throttle>.8)
 const px=x,pz=z
 keys[key]=true
 advance(115)
 assert(gear===1&&hypot(x-px,z-pz)>1.5&&clearance()>1.1)
}
// A long step at maximum speed must not tunnel. Manual reverse still works.
approach(PI/2)
v=21
drivePlayer(.05)
assert(clearance()>=.90999&&v===0)
reverse()
advance(60)
assert(gear===-1&&v<0&&clearance()>1.5)
console.log('Crossed open asphalt, slid along curb and recovered in forward gear')

// Force the left-hand U-turn on Harei HaGilad. The two interior OSM
// nodes must not trigger additional stops inside the turn.
restart(0);cars=[]
const choices=trafficOptions[205]
trafficOptions[205]=choices.filter(e=>e.id===627)
assert.equal(trafficOptions[205].length,1)
spawn(edges[706],edges[706].len-15,0)
trafficOptions[205]=choices
const car=cars[0]
let rotation=0,blink=false
for(let i=0;i<170;i++){
 const heading=car.a
 time+=.05;driveAI(.05)
 const change=wrap(car.a-heading)
 assert(abs(change)<.055)
 rotation+=change
 if(indicator(car)===-1)blink=true
 assert(car.v>1.5)
 assert(match(car.x,car.z,car.a).clear>1)
}
assert(blink&&rotation< -2.9&&rotation> -3.45)
console.log('Continuous U-turn',round(rotation*180/PI),'degrees')

// Advance the signal clock exactly as tick() does, without moving the player.
restart(0)
let peakYaw=0,peakDistance=0
for(let j=0;j<1800;j++){
 const previous=cars.map(o=>[o.x,o.z,o.a,o.v])
 time+=.05
 driveAI(.05)
 for(let o of cars){
  const [px,pz,angle,speed]=previous[o.id]
  peakYaw=max(peakYaw,abs(wrap(o.a-angle)))
  peakDistance=max(peakDistance,hypot(o.x-px,o.z-pz))
  assert(abs(o.v-speed)<.31)
 }
}
console.log('Max change in 50 ms',peakYaw*180/PI,'degrees,',peakDistance,'metres')
assert(peakYaw<.055&&peakDistance<.53)
console.log('vehicles moving',cars.filter(o=>o.v>1).length,cars.length)
assert(cars.filter(o=>o.v>1).length>cars.length*.25)
// Sport uses the same visible roads, with a bounded shoulder and non-fatal impacts.
restart(0);toggleSport()
assert(sport&&mode===-1)
cars=[];keys={ArrowUp:true}
const straight=edges[104]
;[x,z]=at(straight,0);a=straight.angle;loc=match(x,z,a)
for(let i=0;i<480;i++)drivePlayer(.016)
assert.equal(v,200/3.6);assert.equal(personalBest,200)
assert(rpm<8000)
restart(-1,true);cars=[]
v=20;keys={ArrowRight:true,Space:true}
for(let i=0;i<14;i++)drivePlayer(.016)
assert(drift>.2&&v<20)
keys={}
for(let i=0;i<48;i++)drivePlayer(.016)
assert(abs(drift)<.03)
restart(-1,true);cars=[]
;[x,z]=at(testCurb,75,1.3)
a=Math.atan2(testCurb.dx,-testCurb.dz)-PI/2
v=20;loc=match(x,z,a)
for(let i=0;i<10;i++)drivePlayer(.016)
assert(onPaving&&clearance()<0&&v<19)
for(let i=0;i<20;i++)drivePlayer(.016)
assert(clearance()>=-2.81&&abs(v)<1)
keys={ArrowUp:true,ArrowRight:true}
for(let i=0;i<160;i++)drivePlayer(.016)
assert(v>2&&gear===1)
restart(-1,true);running=true
const targetCar=cars[0]
cars=[targetCar]
;[x,z]=[targetCar.x-4.2*sin(targetCar.a),targetCar.z+4.2*cos(targetCar.a)]
a=targetCar.a;v=200/3.6;loc=match(x,z,a)
tick(.016)
assert(running&&targetCar.bump&&v>0&&v<45)
for(let i=0;i<20;i++)tick(.016)
assert(running&&!collision(targetCar))
toggleSport()
assert(!sport&&mode===0&&drift===0&&!onPaving)
console.log('Sport passed 200 km/h, drift, shoulder recovery, high-speed traffic impact and exit')
// A stationary driver should be caught by the first patrol without a crash.
togglePursuit();cars=[];running=true
assert(sport&&chase&&patrols.length===1)
assert(sight(patrols[0],x,z))
for(let i=0;i<400&&running;i++)tick(.016)
assert(!running&&!won&&chase.pinned>=3&&time>3)
restart(-1,true,true);running=true
const first=patrols[0]
assert(!sight(first,x+300,z))
assert(footprints.some(({left,right,north,south})=>{
 const b=(north+south)/2
 return right-left<90&&!sight({x:left-1,z:b},right+1,b)
}))
// Reacquisition cancels the countdown. Each reinforcement moves from its
// own position and the pursuit never grows beyond five units.
chase.lost=14.99;v=4
for(const t of [16,32,48,64,80]){
 time=t;pursuitStep(.016)
 assert.equal(chase.lost,0)
}
assert.equal(chase.heat,5);assert.equal(patrols.length,5)
for(let j=0;j<180;j++){
 const poses=patrols.map(o=>[o.x,o.z])
 time+=.016;pursuitStep(.016)
 patrols.forEach((o,i)=>assert(hypot(o.x-poses[i][0],o.z-poses[i][1])<1))
}
restart(-1,true,true);running=true
const unit=patrols[0]
x+=300
for(let i=0;i<940&&running;i++){time+=.016;pursuitStep(.016)}
assert(won&&!running&&chase.lost>=15)
togglePursuit()
assert(!chase&&!sport&&patrols.length===0&&mode===0)
console.log('Pursuit passed capture, sight, escalation, escape and exit')
`,env)
