// Exercise the actual steering and braking logic on all three routes, with rendering stubbed out.
const fs=require('fs'),vm=require('vm')
let el=new Proxy({style:{},getContext(){return el}},{get:(t,k)=>k in t?t[k]:()=>el})
let env={assert:require('node:assert/strict'),console,innerWidth:1280,innerHeight:800,devicePixelRatio:1,document:{getElementById:()=>el,querySelectorAll:()=>[],createElement:()=>el},onblur:null,onresize:null,onkeydown:null,onkeyup:null,requestAnimationFrame(){},window:{}}
vm.runInNewContext(['fleet','district','roads','architecture','district-art','game'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;\n').split('const openingTip')[0]+`
assert.equal(new Set(district.blocks.map(b=>architecture(...b).site).filter(Boolean)).size,12)
assert(walls.every(w=>Number.isFinite(w.height)&&w.height>0&&w.style))
assert(bays.length>40)
assert.equal(loc.e.name,'ביאליק')
assert.equal(phase({dx:1,dz:0}),0)
assert.equal(phase({dx:0,dz:1}),2)
const art=streetArt(),groups=streetGeometry(art)
assert(art.tiles.length<=256)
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
assert(lightMode)
streetView=null;lightMode=false;renderScale=1
for(const bay of bays){
 const {e,x,z,type}=bay
 const lateral=Math.abs((z-e.z)*e.dx-(x-e.x)*e.dz)
 assert(lateral-specs[type][3]/2>e.r,'Parking intrudes into driving lane')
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
restart(0);for(let j=0;j<1800;j++)driveAI(.05)
console.log('vehicles moving',cars.filter(o=>o.v>1).length,cars.length)
assert(cars.filter(o=>o.v>1).length>cars.length*.25)
`,env)
