'use strict'
const $=x=>document.getElementById(x),canvas=$('view'),c=canvas.getContext('2d'),{sin,cos,abs,min,max,PI,hypot,round,floor}=Math,T=PI*2,clamp=(n,a,b)=>max(a,min(b,n))
let seed=117,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[floor(rnd()*a.length)]
let W,H,F,Y,X,Z,S,C,eye=1.38,queue=[],time=0,x=0,z=0,a=0,v=0,steer=0,keys={},running=false,large=false,gear=1,mode=0,look=0
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,h);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function rect(x,y,w,h,s,r=0){c.fillStyle=s;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}}
function line(p,s,w=1){c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));c.strokeStyle=s;c.lineWidth=w;c.stroke()}
function poly(p,s){c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=s;c.fill()}
function circle(x,y,r,s){c.fillStyle=s;c.beginPath();c.arc(x,y,r,0,T);c.fill()}
function txt(t,x,y,h,s='#fff',weight=600){c.font=weight+' '+h+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=s;c.fillText(t,x,y)}
function local(u,b){return [(u-X)*C+(b-Z)*S,(u-X)*S-(b-Z)*C]}
function proj(u,h,b){let [l,d]=local(u,b);return [W/2+l*F/d,Y+(eye-h)*F/d,d]}
function face(ps,col){
 let q=ps.map(([u,h,b])=>[...local(u,b),h]),out=[],p=q.at(-1)
 for(let j of q){if((p[1]>.16)!=(j[1]>.16)){let t=(.16-p[1])/(j[1]-p[1]);out.push([p[0]+t*(j[0]-p[0]),.16,p[2]+t*(j[2]-p[2])])}if(j[1]>.16)out.push(j);p=j}
 if(out.length)poly(out.map(([l,d,h])=>[W/2+l*F/d,Y+(eye-h)*F/d]),col)
}
function ground(u,b,w,d,col,h=0){face([[u,h,b],[u+w,h,b],[u+w,h,b+d],[u,h,b+d]],col)}
function asset(w,h,paint){let el=document.createElement('canvas');el.width=w;el.height=h;let g=el.getContext('2d');paint(g);return el}
function wall(x1,z1,x2,z2,lo,hi,img,dark=0){
 let [u,d]=local(x1,z1),[u2,d2]=local(x2,z2)
 if(max(d,d2)<.45)return
 let l=d<.45?(.45-d)/(d2-d):0,r=d2<.45?(.45-d)/(d2-d):1
 let screen=t=>W/2+F*(u+(u2-u)*t)/(d+(d2-d)*t),A=screen(l),B=screen(r)
 if(max(A,B)<0||min(A,B)>W||abs(A-B)<.3)return
 if(A>B)return wall(x2,z2,x1,z1,lo,hi,img,dark)
 let inv=p=>(F*u-(p-W/2)*d)/((p-W/2)*(d2-d)-F*(u2-u))
 A=max(A,0);B=min(B,W)
 let n=abs(d-d2)<.01?1:Math.ceil((B-A)/(min(d,d2)>85?10:running?4:2)),h=img.height
 for(let i=0;i<n;i++){let L=A+(B-A)*i/n,R=A+(B-A)*(i+1)/n,t=inv(L),k=inv(R);if(R<0||L>W)continue
 let scale=F/(d+(d2-d)*(t+k)/2)
 let top=Y+(eye-hi)*scale,dy=(hi-lo)*scale+1,cut=max(0,-top/dy),end=min(1,(H-top)/dy)
 if(end>cut)c.drawImage(img,t*img.width,h*cut,(k-t)*img.width,h*(end-cut),L,top+cut*dy,R-L+.8,dy*(end-cut))}
 if(dark)face([[x1,lo,z1],[x2,lo,z2],[x2,hi,z2],[x1,hi,z1]],'#09243940')
}
const trees=Array.from({length:5},()=>asset(320,410,g=>{
 function branch(x,y,u,v,width,color){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 const bend=rnd()*28-14
 branch(160,410,160+bend,215,15,'#544639')
 branch(156,410,156+bend,215,4,'#897960')
 const clusters=Array.from({length:66},()=>{
  const t=rnd()*T,r=Math.sqrt(rnd())*117
  return [160+cos(t)*r,152+sin(t)*r*.86,rnd()]
 })
 for(let [x,y] of clusters)branch(160+bend*.75,260+rnd()*33,x,y,2+rnd()*4,'#514737')
 const palette=['#172e25','#243d2e','#345035','#466039','#657c41','#899d55','#a7b964']
 for(let [x,y,light] of clusters){
  for(let j=0;j<155;j++){
   let a=rnd()*T,r=Math.sqrt(rnd())*37,u=x+cos(a)*r,v=y+sin(a)*r
   let tone=floor((155-v)/58+(y-v)/18+light*2.5+rnd()*2.3)
   g.fillStyle=palette[clamp(tone,0,6)]
   g.beginPath();g.ellipse(u,v,3+rnd()*5,2+rnd()*3,a,0,T);g.fill()
  }
 }
}))
const pennant=asset(140,108,g=>{
 g.fillStyle='#f2f1e8';g.fillRect(0,0,140,108);g.fillStyle=g.strokeStyle='#2854a0'
 g.fillRect(0,9,140,13);g.fillRect(0,86,140,13);g.lineWidth=4
 for(let k of [-1,1]){
  g.beginPath();g.moveTo(70,54+26*k);g.lineTo(47,54-13*k);g.lineTo(93,54-13*k);g.closePath();g.stroke()
 }
})
const {edges,at,match,wrap,missions}=network
const trafficOptions=trafficGraph(edges)
const titles=['מגדל משה אביב','בית אבגד','מגדל יהלום'],targets=missions.map(m=>m.goal)
let goal=targets[0],loc,nav,cars=[]
function origin(){
 const e = edges.find(edge => edge.name === 'ביאליק') || edges[district.start];
 
 ;[x,z] = at(e, 0); 
 a = e.angle;
 loc = match(x,z,a);
}
origin()
const walls=[],props=district.props.filter(([x,z])=>!(x>-93&&x< -63&&z> -152&&z<16)).map(([x,z])=>[x,z,pick(trees)]),kerbs=[],fixtures=[]
const signs=new Map()
function sign(name){
 if(!signs.has(name))signs.set(name,asset(512,108,g=>{
  g.fillStyle='#145279';g.fillRect(0,0,512,108);g.strokeStyle='#e8f6ff';g.lineWidth=5;g.strokeRect(5,5,502,98)
  g.fillStyle='white';g.textAlign='center';g.font='bold 66px Arial';g.fillText(name,256,77,465)
 }))
 return signs.get(name)
}
const physical=edges.filter(e=>e.one||e.from<e.to||!e.next.length&&!e.prev.length||!edges.some(q=>q.from===e.to&&q.to===e.from))
const buildings=district.blocks.map(block=>({ring:block[0],...frontage(...block)}))
function addWalls(ring,design,bottom=0){
 for(let i=0;i<ring.length;i++){
  let [u,b]=ring[i],[l,d]=ring[(i+1)%ring.length],len=hypot(l-u,d-b)
  if(len<.15)continue
  walls.push({u,b,l,d,len,index:i,bottom,...design})
 }
}
for(const {ring,...design} of buildings){
 addWalls(ring,design)
 const profile=towerProfiles[design.label]
 if(profile)addWalls(profile.outline,{...design,height:profile.top,style:profile.style},design.height)
}
for(let ring of district.curbs)for(let i=0;i<ring.length;i++){
 let [u,b]=ring[i],[l,d]=ring[(i+1)%ring.length],len=hypot(l-u,d-b)
 if(len<.05)continue
 kerbs.push({x:u,z:b,dx:(l-u)/len,dz:(d-b)/len,len})
}
// Match the asphalt outline in both renderers, including traffic islands.
// Index segments with enough padding for the player centre and a short step.
const bodyRadius=.91,curbGrid=new Map()
function curbCell(p){return floor(p/12)}
for(const k of kerbs){
 const u=k.x+k.dx*k.len,b=k.z+k.dz*k.len
 for(let i=curbCell(min(k.x,u)-1);i<=curbCell(max(k.x,u)+1);i++)
  for(let j=curbCell(min(k.z,b)-1);j<=curbCell(max(k.z,b)+1);j++){
   const key=i*1000+j
   if(!curbGrid.has(key))curbGrid.set(key,[])
   curbGrid.get(key).push(k)
  }
}
function curbContact(u,b){
 const nearby=curbGrid.get(curbCell(u)*1000+curbCell(b))
 if(!nearby)return
 let best=bodyRadius**2,nx,nz
 for(const k of nearby){
  const dx=u-k.x,dz=b-k.z,t=clamp(dx*k.dx+dz*k.dz,0,k.len)
  const px=dx-t*k.dx,pz=dz-t*k.dz,d=px*px+pz*pz
  if(d<best){best=d;nx=px;nz=pz}
 }
 if(nx===undefined)return
 const distance=Math.sqrt(best)
 return {nx:nx/distance,nz:nz/distance,depth:bodyRadius-distance}
}
// Steps shorter than the radius keep the centre on the road side. Resolve
// adjoining segments together and retain the last safe point in tight corners.
function moveAlongCurbs(dx,dz){
 const steps=Math.ceil(hypot(dx,dz)/.4)
 let contact
 for(let i=0;i<steps;i++){
  let u=x+dx/steps,b=z+dz/steps,k=curbContact(u,b)
  for(let pass=0;k&&pass<5;pass++){
   contact=k
   u+=k.nx*(k.depth+.00001);b+=k.nz*(k.depth+.00001)
   k=curbContact(u,b)
  }
  if(k)break
  x=u;z=b
 }
 return contact
}

const marked=new Set()
for(let e of physical){
 const key=e.to
 if(district.marks[key]!==undefined&&!marked.has(key)){
  marked.add(key);fixtures.push(e)
 }
}
function strip(e,s,end,left,right,col){
 const p=[at(e,s,left),at(e,end,left),at(e,end,right),at(e,s,right)]
 face(p.map(([x,z])=>[x,0,z]),col)
}
function near(e,range){
 let t=clamp((X-e.x)*e.dx+(Z-e.z)*e.dz,0,e.len)
 let u=e.x+e.dx*t-X,b=e.z+e.dz*t-Z
 return u*u+b*b<range*range
}
// Beyond the last playable turn at Zisman, the backdrop carries on below
// the pedestrian bridge. Keep the painted curb at the edge of play.
const westApproach=[[-156,343],[-171,346],[-204.5,353.4],[-270.5,386.3]]
function pavement(){
 rect(0,Y,W,H,grad(Y,H*.75,'#c5c3ba','#d8cebd','#bdb8ab'))
 for(let [p,water] of district.parks)if(hypot(p[0][0]-X,p[0][1]-Z)<170)face(p.map(([u,b])=>[u,0,b]),water?'#72a8b8':'#8fab67')
 for(let i=1;i<westApproach.length;i++){
  const [x,z]=westApproach[i-1],[u,b]=westApproach[i],len=hypot(u-x,b-z)
  const e={x,z,dx:(u-x)/len,dz:(b-z)/len}
  if(hypot(X-x,Z-z)<180){
   strip(e,-1,len+1,-5,5,'#616974')
   for(let t=0;t<len;t+=6)strip(e,t,t+2.8,-.07,.07,'#e0ded6')
  }
 }
 // Paving joints stop at the asphalt mask.
 c.beginPath()
 for(let i=-23;i<=23;i++){
  for(let axis=0;axis<2;axis++){
   const p=axis?[floor(X)+i,floor(Z)-24]:[floor(X)-24,floor(Z)+i]
   const q=axis?[p[0],p[1]+48]:[p[0]+48,p[1]]
   let [l,d]=local(...p),[r,h]=local(...q)
   if(max(d,h)<.5)continue
   if(d<.5){l+=(r-l)*(.5-d)/(h-d);d=.5}
   if(h<.5){r+=(l-r)*(.5-h)/(d-h);h=.5}
   c.moveTo(W/2+l*F/d,Y+eye*F/d);c.lineTo(W/2+r*F/h,Y+eye*F/h)
  }
 }
 c.strokeStyle='#71584235';c.lineWidth=.8;c.stroke()
 // Clip each ground ring at the near plane, preserving traffic islands as holes.
 c.beginPath()
 for(let ring of district.curbs){
  let [pu,pd]=local(...ring.at(-1)),first=true
  function put(u,d){let px=W/2+F*u/d,py=Y+eye*F/d;if(first)c.moveTo(px,py);else c.lineTo(px,py);first=false}
  for(let [x,z] of ring){
   let [u,d]=local(x,z)
   if((pd>.38)!=(d>.38))put(pu+(u-pu)*(.38-pd)/(d-pd),.38)
   if(d>.38)put(u,d)
   pu=u;pd=d
  }
  if(!first)c.closePath()
 }
 c.fillStyle=grad(Y,H*.79,'#9b9fa1','#64696f','#484d53');c.fill('evenodd')
 for(let e of kerbs){
  if(!near(e,69))continue
  strip(e,0,e.len,-.21,-.09,'#f7cc70')
  const dark=squares.some(([u,b,,r])=>hypot(e.x-u,e.z-b)<r+2)
  for(let t=0;t<e.len;t+=2)strip(e,t,min(e.len,t+2),-.025,.27,t%4?'#fff7e9':dark?'#3a4044':'#b44239')
 }
 for(let e of physical){
  if(!near(e,83))continue
  for(let i=1;i<e.lanes;i++){
   let off=(2*i/e.lanes-1)*e.r
   for(let j=0;j<e.len;j+=6)strip(e,j,min(j+3,e.len),off-.065,off+.065,'#eeede0')
  }
  if(e.name==='היצירה'&&e.len>100&&e.z<0){
   for(let j=0;j<e.len;j+=6)strip(e,j,min(e.len,j+3),-.06,.06,'#eeeade')
   for(let t=18;t<e.len;t+=46)for(let off of [-1.65,1.65]){
    strip(e,t-2,t,off-.13,off+.13,'#eeeade')
    face([at(e,t,off-.52),at(e,t+1.35,off),at(e,t,off+.52)].map(([x,z])=>[x,0,z]),'#eeeade')
   }
  }else if(e.one&&e.len>30){
   let t=e.len*.56
   strip(e,t-2,t,-.1,.1,'#eeeade')
   face([at(e,t,-.54),at(e,t+1.36),at(e,t,.54)].map(([x,z])=>[x,0,z]),'#eeeade')
  }
 }
 for(let e of fixtures){
  if(hypot(e.u-X,e.b-Z)>90)continue
  for(let k=-e.r+.32;k<e.r-.45;k+=.91)strip(e,e.len-1.36,e.len+1.36,k,k+.48,'#f1eee6')
 }
 for(const light of signals){
  const {e,x,z}=light
  if(hypot(x-X,z-Z)>92)continue
  strip(e,e.len-2.65,e.len-2.3,-e.r,e.r,'#eeeae1')
  add(x,z,6,()=>signal(light))
 }
}
function phase(e){let t=(time+e.lightOffset)%20;return t<7?2:t<8.5?1:0}
function signal({e,x:u,z:b,hx,hz}){
 if(e.dx*S-e.dz*C<.06)return
 let [p,q,d]=proj(u,0,b),[l,h,f]=proj(hx,5.48,hz)
 if(min(d,f)<.8)return
 let s=F/f
 line([[p,q],[p,q-5.48*F/d],[l,h]],'#343f46',max(1,.12*s))
 rect(l-.35*s,h-.2*s,.7*s,1.7*s,'#152025',s*.1)
 for(let i=0;i<3;i++)circle(l,h+(.14+i*.51)*s,.205*s,i===phase(e)?['#ff3825','#ffcc23','#23ffad'][i]:'#364047')
}
// Parking courts outside the drivable corridor, leaving the side roads open.
const bays=[]
for(let e of physical){
 if(e.name!=='היצירה'||e.z< -147||e.b>3||e.len<24)continue
 for(let t=3;t<e.len-2;t+=2.85)for(let side of [-1,1]){
  const [x,z]=at(e,t,side*6.02),i=bays.length
  if(side===1&&z< -112||z> -87&&z< -81||z> -39&&z< -34)continue
  bays.push({e,t,side,x,z,parked:true,type:[0,4,3,5,1,4,0,2,5,3,0][i%11],empty:i%7===3||i%13===4,a:e.angle+side*PI/2+(i%4?0:PI)})
 }
}
// The rendered asphalt is an even-odd polygon with islands. Also check the
// drivable lane buffers, since the simplified curb and road models differ.
// Only curbs crossing this horizontal band can affect the ray test or
// clearance. Keep broad queries exact for checking whole traffic islands.
const curbBands=new Map()
for(const k of kerbs){
 const end=k.z+k.len*k.dz
 for(let row=floor((min(k.z,end)-4)/10);row<=floor((max(k.z,end)+4)/10);row++){
  if(!curbBands.has(row))curbBands.set(row,[])
  curbBands.get(row).push(k)
 }
}
function sidewalk(u,b,radius){
 if(match(u,b,0).clear>=-radius)return false
 let inside=false
 for(const k of radius>2?kerbs:curbBands.get(floor(b/10))||[]){
  const dx=u-k.x,dz=b-k.z
  if((k.z>b)!==(k.z+k.dz*k.len>b)&&dx<dz*k.dx/k.dz)inside=!inside
  const t=clamp(dx*k.dx+dz*k.dz,0,k.len)
  if((dx-t*k.dx)**2+(dz-t*k.dz)**2<radius**2)return false
 }
 if(inside)return false
 return !bays.some(car=>parkedNear(car,u,b,radius))
}
// Reserve space for cars by checking both ends and both sides of each bay.
// Offset is measured from the edge, independent of lane width.
const footprints=buildings.map(({ring})=>{
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
 return {ring,left:min(...xs),right:max(...xs),north:min(...zs),south:max(...zs)}
})
function outsideBuildings(x,z,r){
 for(const {ring,left,right,north,south} of footprints){
  if(x<left-r||x>right+r||z<north-r||z>south+r)continue
  let inside=false
  for(let i=0;i<ring.length;i++){
   const [u,b]=ring[i],[l,d]=ring[(i+1)%ring.length]
   if((b>z)!==(d>z)&&x<(l-u)*(z-b)/(d-b)+u)inside=!inside
   const dx=l-u,dz=d-b,t=clamp(((x-u)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
   if((x-u-t*dx)**2+(z-b-t*dz)**2<r*r)return false
  }
  if(inside)return false
 }
 return true
}
const parking={'בצלאל':'across',"האחים בז'רנו":'mixed','הבונים':'mixed','שוהם':'mixed',
 'אהליהב':'along','תובל':'along','הרקון':'mixed','יהודית':'along','אביגיל':'along','רות':'along','התע"ש':'along'}
function parkedNear(car,u,b,r){
 const dx=u-car.x,dz=b-car.z
 if(abs(dx)>3+r||abs(dz)>3+r)return false
 return abs(dx*cos(car.a)+dz*sin(car.a))<1.16+r&&abs(dx*sin(car.a)-dz*cos(car.a))<2.56+r
}
function streetParking(){
 for(const e of physical){
  const pattern=parking[e.name]
  if(!pattern||e.len<13)continue
  for(const side of [-1,1]){
   const along=pattern==='along'||pattern==='mixed'&&side===1
   const depth=along?2.46:5.12,half=along?2.82:1.4
   for(let t=4+half;t<=e.len-3-half;t+=half*2){
    const [x,z]=at(e,t,side*(e.r+.14+depth/2))
    const a=e.angle+(along?0:side*PI/2)
    if(bays.some(o=>hypot(o.x-x,o.z-z)<(o.along||along?5.5:2.76)))continue
    if(props.some(([u,b])=>parkedNear({x,z,a},u,b,.25)))continue
    let ok=true
    for(const s of [-1.45,0,1.45]){
     const u=x+sin(a)*s,b=z-cos(a)*s
     if(!sidewalk(u,b,1.1)||!outsideBuildings(u,b,1.23)){ok=false;break}
    }
    if(!ok)continue
    bays.push({e,t,x,z,side,a,along,depth,half,parked:true,type:[4,1,3,0,5,4,2][bays.length%7],empty:bays.length%9===4})
   }
  }
 }
}
streetParking()
for(const bay of bays){
 const {e,t,side,depth=5.15,half=1.43}=bay
 const start=bay.depth?e.r+.14:3.34
 bay.bounds=[t-half,t+half,start*side,(start+depth)*side]
}
// Both renderers use these same anchors. A signal can hang over a lane,
// but its support must be on a curb outside every approach to the junction.
const signals=[],lights=[],bollards=[],furniture=[]
const forkLights=[[-274,117],[-260,112.6],[145,-268],[119,-269.6],[-231,-35],[-264,74]].filter(([x,z])=>sidewalk(x,z,.35))
const busStop={x:198,z:326,dx:.955,dz:-.296}
function makeStreets(){
 function space(u,b,r){
  return hypot(u-busStop.x,b-busStop.z)>3.6+r
   &&!forkLights.some(([x,z])=>hypot(u-x,b-z)<r+.4)
   &&!stationEntrances.some(([x,z])=>abs(x-u)<6+r&&abs(z-b)<2+r)
   &&sidewalk(u,b,r)&&!props.some(([x,z])=>(x-u)**2+(z-b)**2<(r+.38)**2)
   &&!signals.some(s=>(s.x-u)**2+(s.z-b)**2<(r+.36)**2)
 }
 for(const e of edges){
  if(!e.signal)continue
  let best=null,cost=Infinity
  for(let back=0;back<=14;back+=.5){
   if(back>cost)break
   for(let side of [1,-1])for(let d=.65;d<=7;d+=.5){
    let price=back+1.6*d+(side<0?2:0)
    if(price>=cost)break
    const [u,b]=at(e,e.len-back,side*(e.r+d))
    if(!space(u,b,.5))continue
    cost=price
    const [hx,hz]=at(e,e.len-2)
    best={e,x:u,z:b,hx,hz}
   }
  }
  if(best)signals.push(best)
 }
 for(const e of physical){
  if(e.len<17)continue
  for(let t=11;t<e.len-3;t+=23){
   let [x,z]=at(e,t,e.r+.78)
   if(space(x,z,.48)&&!lights.some(l=>hypot(l.x-x,l.z-z)<3))lights.push({e,t,x,z})
  }
  if(e.len<34||e.name==='היצירה'||!e.name)continue
  for(let t=6;t<e.len-4;t+=12){
   let [x,z]=at(e,t,e.r+1.58)
   if(space(x,z,1.19))furniture.push({e,t,x,z})
  }
  for(let t=4;t<e.len-4;t+=3.45){
   let [x,z]=at(e,t,e.r+.58)
   if(space(x,z,.36)&&!lights.some(l=>hypot(l.x-x,l.z-z)<.82))bollards.push({e,x,z})
  }
 }
}
makeStreets()

function createPalm(){
 let state=431
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 return asset(512,768,g=>{
  g.fillStyle='#614a35';g.fillRect(247,190,18,578)
  for(let i=0;i<110;i++){
   g.fillStyle=i%2?'#35291f':'#a4845c'
   g.fillRect(247,190+5.27*i,10+random()*10,1+random()*3)
  }
  for(let i=0;i<38;i++){
   let a=i*2.4,r=95+random()*138,lift=50+random()*68
   const point=t=>[256+cos(a)*r*t,188+sin(a)*r*t*.67-lift*4*t*(1-t)+55*t*t]
   const draw=(p,q,width,col)=>{
    g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke()
   }
   for(let j=0;j<55;j++){
    let t=j/55,p=point(t),q=point(t+.022)
    draw(p,q,3-t*2,'#7a7339')
    for(let side of [-1,1]){
     let sz=(1.1-t)*random()*32+5
     draw(p,[p[0]+sz*(cos(a)-side*sin(a)),p[1]+sz*(1.2+side*cos(a))],2+random()*2,
      ['#203b27','#41592c','#6d7933','#8a964b','#a8b760'][clamp(floor((185-p[1])/90+random()*2.7+1),0,4)])
    }
   }
  }
 })
}
const palmArt=createPalm()
// The map simplifies some medians into asphalt. Only plant the portions
// that still have an island, leaving junctions and crosswalks clear.
const rails=[],plantings=[],streetObjects=[...lights,...signals,...bollards,...furniture]
function clearGround(u,b,r){
 return sidewalk(u,b,r)&&!forkLights.some(([x,z])=>hypot(x-u,z-b)<r+.18)&&!streetObjects.some(o=>hypot(o.x-u,o.z-b)<r+.4)
}
function median(x,z,u,b,kind){
 const length=hypot(u-x,b-z),dx=(u-x)/length,dz=(b-z)/length
 for(let i=1;i<length-1;i+=2){
  const px=x+dx*i,pz=z+dz*i
  if(kind==='hedge'){
   if(clearGround(px,pz,.45))plantings.push([px,pz,'hedge'])
  }else if([-1,0,1].every(s=>clearGround(px+s*dx,pz+s*dz,.08))){
   rails.push({x:px,z:pz,dx,dz})
  }
 }
}
median(104,-270.6,148,-267.5)
median(171,-258,241,-214.4)
median(142,39.5,201,-51)
median(202,-52,239,-102)
median(203,171,213.6,203,'hedge')
median(-248,12,-226,-45,'hedge')
for(const [x,z] of [[-228,-42],[-235,-25],[-241,-9],[-251,24],[-261,58],[-268,90],
 [112,-270],[136,-268.7],[157,-265],[188,-247.6],[218,-229],[-86,-163],[-84,-160],[-89,-164]]){
 if(clearGround(x,z,.32))plantings.push([x,z,'palm'])
}
for(const e of physical){
 if(!['יהודית','אביגיל','רות','תובל','אהליהב','הרי הגלעד','יצחק מודעי'].includes(e.name))continue
 const kind=e.name==='הרי הגלעד'||e.name==='יצחק מודעי'?'hedge':'tree'
 for(const side of [-1,1])for(let t=5;t<e.len-3;t+=kind==='hedge'?2:10){
  const [u,b]=at(e,t,side*(e.r+(kind==='tree'?3.9:1.35)))
  if(!clearGround(u,b,.6)||!outsideBuildings(u,b,1))continue
  if(plantings.some(([x,z])=>hypot(u-x,b-z)<(kind==='hedge'?1.6:7)))continue
  if(!props.some(([x,z])=>hypot(u-x,b-z)<(kind==='hedge'?1:5)))plantings.push([u,b,kind])
 }
}
for(let i=0;i<9;i++)plantings.push([-86.7+5*cos(i*T/9),-162.5+5*sin(i*T/9),'cycad'])
function streetscape(){
 for(const [x,z] of forkLights)add(x,z,3,()=>{
  const [p,q,d]=proj(x,0,z)
  if(d<1||d>125)return
  const s=F/d
  line([[p,q],[p,q-7*s]],'#425454',max(1,.13*s))
  for(const side of [-1,1])line([[p,q-7*s],[p+side*2.45*s,q-8.16*s]],'#536569',max(1,.14*s))
 })
 const {x:ux,z:uz,dx,dz}=busStop
 add(ux,uz,4,()=>{
  const p=(t,h,r)=>[ux+t*dx+r*dz,h,uz+t*dz-r*dx]
  face([p(-2.8,2.6,1),p(2.8,2.6,1),p(2.8,2.6,-1),p(-2.8,2.6,-1)],'#393f46')
  face([p(-2.7,0,-.9),p(2.7,0,-.9),p(2.7,2.6,-.9),p(-2.7,2.6,-.9)],'#5e879188')
  for(const t of [-2.6,0,2.6])face([p(t,0,-.9),p(t+.1,0,-.9),p(t+.1,2.6,-.9),p(t,2.6,-.9)],'#354348')
  face([p(2,2,.9),p(2.8,2,.9),p(2.8,2.58,.9),p(2,2.58,.9)],'#eaaa23')
 })
 for(const {x,z,span,paint,caption} of crossings){
  if(hypot(X-x,Z-z)>200)continue
  add(x,z,span,()=>{
   for(const s of [-span,span]){
    face([[x-.46,0,z+s],[x+.46,0,z+s],[x+.46,5.8,z+s],[x-.46,5.8,z+s]],paint)
    face([[x,0,z+s-.31],[x,0,z+s+.31],[x,5.8,z+s+.31],[x,5.8,z+s-.31]],paint)
   }
   face([[x-1.6,5.5,z-span],[x+1.6,5.5,z-span],[x+1.6,5.5,z+span],[x-1.6,5.5,z+span]],paint)
   const u=x+(X<x?-1.6:1.6)
   face([[u,5.5,z-span],[u,5.5,z+span],[u,8.1,z+span],[u,8.1,z-span]],paint)
   wall(u,z-8,u,z+8,5.87,8,sign(caption))
  })
 }
 for(const {x,z,dx,dz} of rails)if(hypot(X-x,Z-z)<68){
  const at=(t,h)=>[x+t*dx,h,z+t*dz]
  for(const y of [.18,.88])face([at(-1,y),at(1,y),at(1,y+.07),at(-1,y+.07)],'#284a41')
  for(let i=-1;i<1;i+=.25)face([at(i,0),at(i+.04,0),at(i+.04,.9),at(i,.9)],'#37544b')
 }
 for(const [u,b,kind] of plantings){
  if(hypot(X-u,Z-b)>105)continue
  add(u,b,3,()=>{
   const [p,q,d]=proj(u,0,b)
   if(d<.85)return
   const h=kind==='hedge'?1.07:kind==='cycad'?1.8:kind==='palm'?10:8
   const tree=materials.trees?.[kind==='palm'?3:abs(round(u+3*b))%3]
   const w=h<2?2.25:kind==='palm'?6.7:7.6
   const img=h<2?trees[2]:tree||(kind==='palm'?palmArt:trees[2])
   c.drawImage(img,p-w*.5*F/d,q-h*F/d,w*F/d,h*F/d)
  })
 }
}
function courts(){
 for(let {e,bounds:[lo,hi,start,end],x,z} of bays){
  if(abs(z-Z)>100||abs(x-X)>100)continue
  strip(e,lo,hi,start,end,'#ac998e')
  strip(e,lo,lo+.09,start,end,'#e5dfcd')
 }
 // Project afternoon shadows onto the road and paving.
 c.beginPath()
 for(let {u,b,l,d,height} of walls){
  if(abs(u-X)>110||abs(b-Z)>115||(d-b)<0)continue
  let h=min(26,height),points=[[u,b],[l,d],[l+h*.49,d+h*.22],[u+h*.49,b+h*.22]]
  let prev=local(...points.at(-1)),first=true
  const put=(x,z)=>{let a=W/2+x*F/z,b=Y+eye*F/z;if(first)c.moveTo(a,b);else c.lineTo(a,b);first=false}
  for(let p of points){
   let [x,z]=local(...p)
   if((prev[1]>.4)!=(z>.4))put(prev[0]+(x-prev[0])*(.4-prev[1])/(z-prev[1]),.4)
   if(z>.4)put(x,z)
   prev=[x,z]
  }
  if(!first)c.closePath()
 }
 c.fillStyle='#11264044';c.fill()
}
function square(){
 for(const [cx,cz,,radius] of squares){
  if(hypot(X-cx,Z-cz)<135)face(Array.from({length:32},(_,i)=>[cx+radius*cos(i*T/32),.04,cz+radius*sin(i*T/32)]),'#79944c')
 }
 const [u,b]=squares[0]
 if(hypot(X-u,Z-b)>240)return
 const disc=(r,h,s)=>face(Array.from({length:36},(_,i)=>[u+r*cos(i*T/36),h,b+r*sin(i*T/36)]),s)
 disc(8.6,.1,'#829853');disc(5,.13,'#56733a')
 for(let i=0;i<3;i++){
  const x=u+cos(i*T/3)*3,z=b+sin(i*T/3)*3
  add(x,z,4,()=>{
   const [p,q,d]=proj(x,0,z)
   if(d>1)c.drawImage(trees[i],p-3*F/d,q-7.8*F/d,6*F/d,7.8*F/d)
  })
 }
}
function stationView(){
 for(const [u,b,letter] of stationEntrances){
  if(hypot(u-X,b-Z)>135)continue
  add(u,b,6,()=>{
   const side=Z>b?1:-1,z=b+side*2
   face([[u-6,3.6,b-2],[u+6,3.6,b-2],[u+6,3.6,b+2],[u-6,3.6,b+2]],'#eef0e9')
   for(const x of [u-5,u,u+5])face([[x,0,z],[x+.22,0,z],[x+.22,3.6,z],[x,3.6,z]],'#bbcbd0')
   face([[u-6,0,z],[u+6,0,z],[u+6,1.2,z],[u-6,1.2,z]],'#65848d')
   const end=u+(X>u?6:-6),board=sign('אבא הלל · '+letter)
   wall(u-3,z,u+3,z,2.65,3.75,board)
   for(const t of [b-2,b+1.75])face([[end,0,t],[end,0,t+.25],[end,3.65,t+.25],[end,3.65,t]],"#b3c1c4")
   wall(end,b-2,end,b+2,2.77,3.65,board)
   face([[end,3.65,b-2],[end,3.65,b+2],[end,3.82,b+2],[end,3.82,b-2]],'#cf3846')
  })
 }
}
function roadside(){
 for(let {x:u,z:b} of bollards){
  if(abs(u-X)>48||abs(b-Z)>48)continue
  add(u,b,1,()=>{
   let [p,q,d]=proj(u,0,b)
   if(d<.6)return
   let s=F/d
   rect(p-.07*s,q-.74*s,.14*s,.74*s,'#344450')
   rect(p-.07*s,q-.67*s,.14*s,.08*s,'#e9eadc')
  })
 }
}
function facades(){
 // A wall hides more distant walls only where it covers their full apparent height.
 const skyline=new Float32Array(Math.ceil(W/6)),visible=[]
 for(let w of walls){
  const {u,b,l,d,len,height}=w
  if((l-u)*(Z-b)-(d-b)*(X-u)>=0)continue
  const t=clamp(((X-u)*(l-u)+(Z-b)*(d-b))/(len*len),0,1),dist=hypot(X-u-t*(l-u),Z-b-t*(d-b))
  if(dist>(height>44?580:192))continue
  let [ax,az]=local(u,b),[bx,bz]=local(l,d)
  if(max(az,bz)<.45)continue
  if(az<.45){ax+=(bx-ax)*(.45-az)/(bz-az);az=.45}
  if(bz<.45){bx+=(ax-bx)*(.45-bz)/(az-bz);bz=.45}
  let a=(W/2+ax*F/az)/6,bx2=(W/2+bx*F/bz)/6
  let left=max(0,min(a,bx2)),right=min(W/6,max(a,bx2))
  if(left<right)visible.push({w,dist,left,right,az,bz})
 }
 visible.sort((a,b)=>a.dist-b.dist)
 for(let {w,dist,left,right,az,bz} of visible){
  const {u,b,l,d,len,height,k,label,style,awning,index,bottom}=w
  let top=(height-eye)/min(az,bz),low=(height-eye)/max(az,bz),hidden=true
  for(let j=floor(left);j<right;j++)if(skyline[j]<top){hidden=false;break}
  if(hidden&&dist>30)continue
  for(let j=Math.ceil(left);j+1<=right;j++)skyline[j]=max(skyline[j],low)
  const nx=(d-b)/len,nz=(u-l)/len
  add((u+l)/2,(b+d)/2,len/2,()=>{
   const dark=nx>.25||nz>.65,base=bottom||min(4.2,height*.72)
   const glass=['azure','mirror','silver','grid','sapphire'].includes(style)
   const rows=max(1,round((height-base)/3.63)),cols=clamp(round(len/(glass?1.55:2.8)),1,40)
   const material=style==='sapphire'&&index<5?'stone':style
   const [upper,ground]=finishesFor(material,w.use,k)
   const img=elevation(upper,len,height-base,k%3)||facadeTexture(material,dist>105?min(24,2*round(cols/2)):cols,rows,style==='sapphire'?(index===18?0:1):k%3)
   wall(u,b,l,d,base,height,img,dark)
   if(!bottom&&dist<105){
    wall(u,b,l,d,0,base,elevation(ground,len,base,k%2)||facadeTexture(w.use==='homes'||w.use==='offices'?'lobby':awning||k%2?'shop':'lobby',clamp(round(len/4),1,14),1,k%4),dark)
    if(label&&len>9){
     const s=min(.4,4/len)
     wall((u+l)/2-(l-u)*s,(b+d)/2-(d-b)*s,(u+l)/2+(l-u)*s,(b+d)/2+(d-b)*s,base-1,base,sign(label))
    }
    if(awning&&len>8){
     const caption=['מאפה','משרדים','קפה','מרכז העסקים','סטודיו','מסעדה','מעדנייה','שירותי דפוס','בית קפה','תכשיטים'][k]
     if(dist<55&&abs(d-b)>abs(l-u)){
      wall(u+(l-u)*.28,b+(d-b)*.28,u+(l-u)*.72,b+(d-b)*.72,3.36,4.18,sign(caption))
     }
     let count=Math.ceil(len/7)
     for(let i=0;i<count;i++){
      const p=(t,h,r)=>[u+(l-u)*t+nx*r,h,b+(d-b)*t+nz*r]
      const a=(i+.03)/count,e=(i+.97)/count
      face([p(a,3.4,0),p(e,3.4,0),p(e,2.7,1.55),p(a,2.7,1.55)],awning)
      face([p(a,2.7,1.55),p(e,2.7,1.55),p(e,2.47,1.55),p(a,2.47,1.55)],awning)
      if(dist<35)for(let j=0;j<18;j+=2){
       const t=a+(e-a)*j/18,v=t+(e-a)/18
       face([p(t,3.4,0),p(v,3.4,0),p(v,2.47,1.55),p(t,2.47,1.55)],'#fff6d95c')
      }
     }
    }
   }else face([[u,0,b],[l,0,d],[l,base,d],[u,base,b]],'#576572')
   if(dist>95)face([[u,bottom,b],[l,bottom,d],[l,height,d],[u,height,b]],'rgba(208,222,235,'+min(.66,(dist-95)/730)+')')
  },dist+2)
 }
}
function guides(){
 if(mode<0||nav.dist<8)return
 const pts=nav.path
 let n=0,d=7
 for(let i=1;i<pts.length&&n<46;i++){
  const [u,b]=pts[i-1],[l,h]=pts[i],len=hypot(l-u,h-b)
  if(len<.01)continue
  const e={x:u,z:b,dx:(l-u)/len,dz:(h-b)/len}
  while(d<n+len&&d<=46){
   const t=d-n
   face([at(e,t,-.63),at(e,t+.85),at(e,t,.63),at(e,t-.39,.63),at(e,t+.45),at(e,t-.39,-.63)].map(([u,b])=>[u,.01,b]),'#53fbd09c')
   d+=6
  }
  n+=len
 }
}
function cameraPose(){
 const seat=.31+lateralG*.083
 X=x-seat*cos(a);Z=z-seat*sin(a)
 S=sin(a+look);C=cos(a+look)
 F=min(W*(H>W?.79:.67),H*1.1)
 Y=H*((H>W?.49:.46)+pitch*.0018)
}
// Reproject the baked shadows into the lower part of the windscreen only.
let shadeMap,shadeFrame,shadePixels,horizon
function ambientStreet(){
 if(!shadeMap){
  const sheet=asset(2048,2048,g=>{
   g.translate(1024,1024);g.scale(2,2);g.beginPath()
   for(const ring of district.curbs){
    g.moveTo(...ring[0]);for(const p of ring)g.lineTo(...p);g.closePath()
   }
   roadWear(g)
   for(const [u,b,kind] of [...props,...plantings]){
    if(kind==='cycad'||kind==='hedge')continue
    g.save();g.translate(u,b);g.rotate(.41)
    g.fillStyle='#0e1f3266';g.fillRect(0,-.17,3.4,.34)
    for(let j=0;j<17;j++){
     const x=3.4+2*cos(j*2.4),z=1.54*sin(j*2.4)
     g.beginPath();g.arc(x,z,.8+.53*cos(j*4.6),0,T);g.fillStyle='#0b192b30';g.fill()
    }
    g.restore()
   }
   for(const {x,z,span} of crossings){
    g.fillStyle='#0b1b305c';g.fillRect(x+1.3,z-span+1.3,3.4,2*span)
   }
  })
  const rgba=sheet.getContext('2d').getImageData(0,0,2048,2048).data
  if(!ArrayBuffer.isView(rgba))return
  shadeMap=new Uint8Array(2048*2048)
  for(let i=0;i<shadeMap.length;i++)shadeMap[i]=rgba[4*i+3]
 }
 const w=min(832,round(W)),h=round((H*.78-Y)*w/W)
 if(h<1)return
 if(!shadeFrame||shadeFrame.width!==w||shadeFrame.height!==h){
  shadeFrame=asset(w,h,g=>{shadePixels=g.createImageData(w,h)})
 }
 const pixels=shadePixels.data,imul=Math.imul
 let i=0
 for(let row=0;row<h;row++){
  const depth=eye*F*w/(W*(row+.5)),step=eye/(row+.5)
  const dx=C*step,dz=S*step,grain=max(0,1-depth/29)
  let u=X+S*depth-dx*w*.5,b=Z-C*depth-dz*w*.5
  for(let j=0;j<w;j++,u+=dx,b+=dz){
   const p=(1024+2*u)|0,q=(1024+2*b)|0
   const alpha=shadeMap[(q<<11)+p]||0
   const n=imul(((u*18)|0)^imul((b*18)|0,1973),1597334677)>>>24
   pixels[i++]=11;pixels[i++]=23;pixels[i++]=39;pixels[i++]=alpha+n*.22*grain
  }
 }
 shadeFrame.getContext('2d').putImageData(shadePixels,0,0)
 c.drawImage(shadeFrame,0,Y,W,h*W/w)
}
function skyline(){
 if(!horizon)horizon=asset(4096,320,g=>{
  for(let plane=0;plane<2;plane++){
   for(let j=0;j<104;j++){
    const x=j*40+plane*12,h=25+floor((plane?76:184)*(.5+.5*cos(j*7.31+plane+sin(j*2.7)))**3)
    g.fillStyle=plane?'#a4a8ac':'#bdc7cb';g.fillRect(x,320-h,43,h)
    g.fillRect(x+8,315-h,17,6)
    g.fillStyle=plane?'#ccd0ce':'#d7e0df';g.fillRect(x,320-h,10,h)
    for(let y=326-h;y<320;y+=7)g.fillRect(x+13,y,28,3)
   }
  }
 })
 const scale=F*T/4096
 c.save();c.globalAlpha=.66
 for(let l=-((a+look)%T+T)%T*F+W/2-T*F;l<W;l+=T*F)c.drawImage(horizon,l,Y-319*scale,4096*scale,320*scale)
 c.restore()
}
function world(){
 rect(0,0,W,Y+3,grad(0,Y,'#67b3e3','#c1e0ee','#ffefd8'))
 skyline();queue=[];pavement();courts();ambientStreet();roadside();streetscape();stationView();square();guides();facades()
 for(let {e,t,x:u,z:b} of lights){
  if(hypot(X-u,Z-b)>88)continue
  add(u,b,4,()=>{
   let [p,q,d]=proj(u,0,b)
   if(d<1)return
   let s=F/d
   line([[p,q],[p,q-6*s],[p+e.dz*1.7*s,q-6.24*s]],'#465560',max(1,.1*s))
   rect(p+e.dz*1.7*s-.55*s,q-6.32*s,1.1*s,.17*s,'#243440')
   if(['היצירה','ביאליק','אבא הלל'].includes(e.name))c.drawImage(pennant,p-1.17*s,q-5.41*s,1.17*s,.86*s)
   if(e.name&&t===11&&d<52)c.drawImage(sign(e.name),p-1.3*s,q-3.5*s,2.6*s,.56*s)
  })
 }
 for(let [u,b,img] of props){
  if(abs(u-X)>99||abs(b-Z)>99)continue
  let [p,q,d]=proj(u,0,b);if(d<1||p< -3*F/d||p>W+3*F/d)continue
  let s=F/d

  const k=abs(round(11*u+5*b)),h=5.2+(k%27)/8,w=h*(.78+(k%9)*.032)
  const tree=materials.trees?.[k%3]||img
  add(u,b,4,()=>c.drawImage(tree,p-w*.5*s,q-h*s,w*s,h*s))
 }
 for(let car of bays)if(!car.empty&&hypot(X-car.x,Z-car.z)<86)add(car.x,car.z,3,()=>vehicle(car))
 for(let car of cars.concat(patrols))add(car.x,car.z,3,()=>vehicle(car))
 marker()
 queue.sort((a,b)=>b[0]-a[0]);for(let [,fn] of queue)fn()
}
function add(u,b,r,fn,dist){let [l,d]=local(u,b);if(d> -r&&d<580&&abs(l)<(d+r)*W/(2*F)+r)queue.push([dist??hypot(l,d),fn])}
function vehicle(o){
 let [l,d]=local(o.x,o.z),model=meshes[o.type]||meshes.find(Boolean)
 if(!model||d<.15||abs(l)>d*W/(2*F)+3)return
 let angle=o.a-a-look,ex=model.width*.46,ez=model.length*.48
 let p=cos(o.a),q=sin(o.a)
 for(let i=o.parked&&d>12?1:0;i<3;i++){
 let j=1.12-i*.105
 face(Array.from({length:16},(_,k)=>{
  let u=ex*j*Math.sign(cos(k*T/16))*abs(cos(k*T/16))**.45,b=ez*j*Math.sign(sin(k*T/16))*abs(sin(k*T/16))**.45
  return [o.x+p*u-q*b,0,o.z+q*u+p*b]
 }),['#10182730','#08101c66','#060b13a0'][i])
 }
 projectCar(c,model,l,d,angle,F,W/2,Y,eye,o.brake,640,W,o.parked,indicator(o))
 if(o.police)patrolBar(l,d,F,W/2,Y,eye,model.height)
}
function marker(){
 if(mode<0)return
 const e=edges[district.goals[mode]]
 let [u,b]=goal,t=e.len*.6,w=min(2.75,e.r-.24)
 strip(e,t-6,t+6,-w,w,'#16ffbc77')
 add(u,b,3,()=>{let [p,q,d]=proj(u,3,b);if(d<2)return;let r=min(33,F/d);circle(p,q,r,'#0f403e');txt('⚑',p,q,r*1.4,'#71ffce')})
}
function arrived(){
 const e=edges[district.goals[mode]],dx=x-goal[0],dz=z-goal[1]
 return abs(dx*e.dx+dz*e.dz)<6&&abs(dx*e.dz-dz*e.dx)<min(2.75,e.r-.24)
}
// Interior drawn at display resolution even when the world uses adaptive resolution.
const leather=asset(128,128,g=>{
 let state=39
 for(let i=0;i<6200;i++){
  state=Math.imul(state,1664525)+1013904223>>>0
  g.fillStyle=state&2048?'#ffffff12':'#00000035'
  g.fillRect(state&127,state>>>12&127,1.35,.85)
 }
})
let grainPattern
function cockpit(){
 const small=H>W,coarse=window.matchMedia?.('(pointer:coarse)').matches
 let s=min(W/(small?790:1220),H/875),w=W/(2*s),speed=round(abs(v)*3.6)
 if(typeof Path2D==='undefined')return
 c.save()
 rect(0,0,W,H*.29,grad(0,H*.29,'#17415a60','#4c8eaa10','#37667f00'))
 const fade=c.createRadialGradient(W/2,H*.47,W*.2,W/2,H*.47,W*.66)
 fade.addColorStop(0,'#07193300');fade.addColorStop(1,'#0a192d4a')
 rect(0,0,W,H,fade)
 for(let i of [1,-1]){
  c.save()
  if(i<0){c.translate(W,0);c.scale(-1,1)}
  let b=W*(small?.084:.127)
  poly([[0,0],[b,0],[0,H*.713]],'#080e15')
  poly([[0,0],[b*.9,0],[0,H*.687]],grad(0,H*.63,'#10171f','#343b44','#1b2128'))
  line([[b*.82,0],[0,H*.627]],'#62686e',1)
  c.restore()
 }
 rect(0,0,W,H*.019,grad(0,H*.019,'#1b2229','#0b1014'))
 c.translate(W/2,H);c.scale(s,s)
 grainPattern??=c.createPattern(leather,'repeat')
 function surface(path,fill){
  c.fillStyle=fill;c.fill(path)
  c.fillStyle=grainPattern;c.fill(path)
 }
 const dash=new Path2D()
 dash.moveTo(-w,0);dash.lineTo(-w,-255);dash.quadraticCurveTo(-w*.32,-284,0,-280)
 dash.bezierCurveTo(235,-279,w*.72,-249,w,-264);dash.lineTo(w,0);dash.closePath()
 surface(dash,grad(-280,-38,'#5e6871','#2e373f','#10151b','#181e26'))
 for(let i=-1;i<=1;i+=2){
  c.save();c.scale(i,1)
  poly([[296,-247],[425,-243],[438,-234],[286,-237]],'#0f161b')
  line([[288,-235],[440,-232]],'#a2a9ab',1.6)
  c.restore()
 }
 line([[-w,-200],[w,-196]],'#0a0d11',3)
 c.setLineDash([5,3]);line([[-w,-193],[w,-189]],'#d5cdc084',1.3);c.setLineDash([])
 rect(252,-172,w,63,'#090d12',9)
 for(let i=0;i<6;i++)rect(264,-167+i*9.8,w,4,grad(-167+i*9.8,-163+i*9.8,'#58626b','#171d25'))
 rect(259,-111,w,9,grad(-111,-102,'#c0c9cc','#7f868b','#252c34'))
 rect(259,-100,w,2.5,'#68edd6')
 for(let i=0;i<2;i++){
  rect(370+i*148,-172,8,60,'#080b10',2)
  rect(348+i*148,-146,47,8,grad(-146,-138,'#c2c9d1','#69727a','#303942'),3)
 }
 const cover=new Path2D()
 cover.moveTo(-295,-53);cover.quadraticCurveTo(-269,-280,-158,-285);cover.quadraticCurveTo(0,-301,158,-285)
 cover.quadraticCurveTo(269,-280,295,-53);cover.closePath()
 surface(cover,grad(-290,-105,'#4c5864','#151d25','#050910'))
 rect(-218,-253,436,194,grad(-253,-59,'#080b0f','#101e2c','#070b10'),68)
 function arc(px,py,r,start,end,width,color){
  c.beginPath();c.arc(px,py,r,start,end);c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 function dial(p,n,lim,unit){
  const y=-154,angle=2.42+4.58*n/lim
  const glow=c.createRadialGradient(p,y,10,p,y,77)
  glow.addColorStop(0,'#101621');glow.addColorStop(.82,'#10222c');glow.addColorStop(1,'#08111d')
  circle(p,y,77,'#070a10');circle(p,y,74,glow)
  arc(p,y,73,0,T,3,grad(-230,-80,'#d3dae2','#3c464f','#838e99','#283540'))
  arc(p,y,65,2.42,7,3,'#324752')
  arc(p,y,65,2.42,angle,3.5,sport?'#ff9151':'#67f4d5')
  for(let i=0;i<=40;i++){
   const A=2.42+i*4.58/40
   const at=r=>[p+cos(A)*r,y+sin(A)*r]
   line([at(66),at(i%5?62:55)],i>32&&p<0?'#fc684d':i%5?'#8ba7ac':'#f4fdff',i%5?1.2:2)
   if(i%5===0)txt(i*lim/40,...at(45),11)
  }
  txt(unit,p,y+24,9,'#9bb1bf')
  line([[p,y],[p+cos(angle)*61,y+sin(angle)*61]],'#ff623c',3.6)
  circle(p,y,8,'#778896');circle(p,y,6,'#19232b')
 }
 dial(-121,rpm/1000,8,'×1000');dial(121,speed,sport?200:160,'km/h')
 txt(speed,0,-166,50,'white',600);txt('km/h',0,-133,13,'#c0d0de')
 rect(-15,-228,30,27,'#144641',6);txt(gear>0?'D':'R',0,-214,18,'#7effd7')
 c.translate(0,-42);c.rotate(steer*6.8)
 function rim(r,width,color){arc(0,0,r,0,T,width,color)}
 rim(239,46,'#06090e')
 rim(239,42,grad(-264,-99,'#68727b','#29333e','#192129','#0a1017'))
 rim(238,40,grainPattern)
 rim(255,2,'#a7b0b64d');rim(221,3,'#090d14')
 c.setLineDash([4,4]);rim(224,1.6,'#b6b4ad');c.setLineDash([])
 for(let i of [-1,1]){
  c.save();c.scale(i,1)
  poly([[223,-46],[80,-39],[61,63],[215,30]],grad(-44,24,'#3d474d','#10151b','#0a0f14'))
  line([[218,24],[119,24],[78,54]],'#bac4ca',5)
  rect(116,-31,82,44,'#080e12',9)
  rect(118,-29,78,39,grad(-29,10,'#46505a','#1d252e'),7)
  for(let x of [142,172])rect(x,-27,1,35,'#0f1518')
  c.restore()
  txt(i>0?'−    ◇    +':'‹    OK    ›',i*157,-9,12)
 }
 rect(-115,-62,230,163,'#05090d',51)
 rect(-112,-59,224,159,grad(-59,42,'#45515c','#29323b','#121a22'),49)
 rect(-112,-59,224,159,grainPattern,49)
 line([[-24,-14],[0,-28],[24,-14],[0,3],[-24,-14]],'#bfc9ce',4);line([[-12,-15],[0,-7],[12,-15]],'#dde7ed',3)
 c.restore()
 if(!small&&W<640&&!coarse){
  let y=H-40
  rect(W*.5-49,y-19,98,38,'#0c1724f2',12)
  txt(speed,W*.5-20,y,23);txt('km/h',W*.5+10,y+2,10,'#b9ced6');txt(gear>0?'D':'R',W*.5+31,y,14,'#6cffd2')
 }
}
let zoom=1,centerX=-70,centerZ=-20,mapScale=1
const baseMap=asset(2400,2400,g=>{
 g.scale(2,2);g.translate(660,640)
 g.fillStyle='#142736';g.fillRect(-660,-640,1200,1200)
 function shape(ring,col){g.beginPath();for(let pt of ring)g.lineTo(...pt);g.closePath();g.fillStyle=col;g.fill()}
 for(let [p,water] of district.parks)shape(p,water?'#1e6387':'#235047')
 g.lineCap='round';g.lineJoin='round'
 for(let [kind,pts] of district.backdrop){
  g.strokeStyle=kind==='rail'?'#64717d':kind==='motorway'?'#3b5264':'#2b4253'
  g.lineWidth=kind==='rail'?1.4:kind==='motorway'?11:5
  g.beginPath();for(let p of pts)g.lineTo(...p);g.stroke()
 }
 // Draw the same polygon as the driving surface, including median openings.
 // Cache the expensive details once for both the dashboard and full map.
 for(const {ring,height,label} of buildings){
  const tower=towerProfiles[label]
  g.save();g.translate(1.5,2.5);shape(ring,'#0c1f2b');g.restore()
  shape(ring,height>80?'#456479':height>30?'#344f61':'#294354')
  g.strokeStyle='#537183';g.lineWidth=.46;g.stroke()
  if(tower)shape(tower.outline,'#456479')
 }
 for(const [x,z,,radius] of squares){
  g.fillStyle='#377562';g.beginPath();g.arc(x,z,radius,0,T);g.fill()
 }
 for(const [x,z] of [...props,...plantings]){
  g.fillStyle='#386756';g.beginPath();g.arc(x,z,1.65,0,T);g.fill()
 }
 g.beginPath()
 for(const ring of district.curbs){
  g.moveTo(...ring[0]);for(const p of ring)g.lineTo(...p);g.closePath()
 }
 g.lineWidth=2.4;g.strokeStyle='#0c1d2c';g.stroke()
 g.fillStyle='#58768b';g.fill('evenodd')
 g.save();g.clip('evenodd')
 for(const e of physical)if(e.lanes>=3){
  g.strokeStyle='#708ea1';g.lineWidth=2*e.r
  g.beginPath();g.moveTo(e.x,e.z);g.lineTo(e.u,e.b);g.stroke()
 }
 g.setLineDash([2.7,3.3]);g.lineWidth=.42;g.strokeStyle='#c1d5df88'
 for(const e of physical)for(let i=1;i<e.lanes;i++){
  const offset=e.r*(2*i/e.lanes-1)
  g.beginPath();g.moveTo(...at(e,0,offset));g.lineTo(...at(e,e.len,offset));g.stroke()
 }
 g.setLineDash([])
 for(const e of fixtures){
  g.strokeStyle='#dbe7eea8';g.lineWidth=.52;g.beginPath()
  for(let t=-e.r+.32;t<e.r-.45;t+=.91){
   g.moveTo(...at(e,e.len-1.36,t));g.lineTo(...at(e,e.len+1.36,t))
  }
  g.stroke()
 }
 for(const {x,z,span} of crossings){
  g.fillStyle='#273843';g.fillRect(x-2.4,z-span,4.8,span*2)
  g.fillStyle='#9aaeb2';g.fillRect(x-1.6,z-span,3.2,span*2)
 }
 for(let e of physical)if(e.one&&e.len>16){
  g.save();g.translate(...at(e,e.len*.5));g.rotate(e.angle)
  g.beginPath();g.moveTo(-2,2);g.lineTo(0,-1.6);g.lineTo(2,2);g.strokeStyle='#b7cfdd';g.lineWidth=1.15;g.stroke();g.restore()
 }
 g.restore()
})
// Derive names and anchors from the same footprints as the street scene.
const mapPlaces=[[3,343,'רכבת קלה · אבא הלל',1,'#ff9a94'],[-424,152,'סבידור מרכז',1,'#84d9fc'],
 [-380,35,'נתיבי איילון',1.4,'#aec9df'],...squares.map(([u,b,name])=>[u,b,name,1.55,'#92dfb6'])]
for(const {ring,label,height} of buildings){
 if(!label||label.startsWith('כניסה צפונית')||label==='מכללת שנקר'&&ring[0][1]>0)continue
 const [u,b]=[0,1].map(i=>ring.reduce((sum,p)=>sum+p[i],0)/ring.length)
 const level=titles.includes(label)||label==='מגדל ספיר'||label==='מכללת שנקר'?1:
  towerProfiles[label]||height>=100?1.4:2.25
 mapPlaces.push([u,b,label,level,'#ffd69e'])
}
mapPlaces.sort((p,q)=>p[3]-q[3])
const placesByMission=[null,...titles].map(target=>mapPlaces.slice().sort((a,b)=>Number(b[2]===target)-Number(a[2]===target)))
function mapAnnotations(w,r,scale,used){
 const sx=u=>w/2+(u-centerX)*scale,sy=b=>r/2+(b-centerZ)*scale
 function reserve(x,y,hw,hh){
  if(x-hw<3||x+hw>w-3||y-hh<35||y+hh>r-32)return false
  if(used.some(([u,b,l,d])=>abs(x-u)<hw+l&&abs(y-b)<hh+d))return false
  used.push([x,y,hw,hh]);return true
 }
 c.save();c.translate(centerX,centerZ);c.scale(1/scale,1/scale);c.translate(-w/2,-r/2)
 used.push([sx(x),sy(z),16,16])
 if(mode>=0)used.push([sx(goal[0]),sy(goal[1]),11,11])
 if(zoom>2)for(const [u,b,letter] of stationEntrances){
  const px=sx(u),py=sy(b)
  if(!reserve(px,py,10,10))continue
  rect(px-9,py-9,18,18,'#c63647',5);txt(letter,px,py,12)
 }
 const target=titles[mode]
 for(const [u,b,name,level,tint] of placesByMission[mode+1]){
  if(zoom<level&&name!==target)continue
  const px=sx(u),py=sy(b),active=name===target,color=active?'#62ffd1':tint
  if(px<4||px>w-4||py<38||py>r-36)continue
  c.font='bold 13px Arial'
  const half=c.measureText(name).width/2+7
  const cx=clamp(px,half+6,w-half-6)
  for(const offset of [-18,18,-34,34]){
   const cy=py+offset
   if(!reserve(cx,cy,half+3,13))continue
   line([[px,py],[cx,cy]],color,1.4)
   circle(px,py,3.3,color)
   rect(cx-half,cy-10,half*2,20,'#0c1d2bf5',5);txt(name,cx,cy,13,color)
   break
  }
 }
 c.restore()
}
const labels=[]
for(let e of physical.slice().sort((a,b)=>b.len-a.len)){
 if(!e.name||e.len<9||e.name.startsWith('כיכר'))continue
 let [u,b]=at(e,e.len/2)
 if(labels.some(l=>l[2]===e.name&&hypot(l[0]-u,l[1]-b)<240))continue
 labels.push([u,b,e.name,e.angle-PI/2])
}
function hud(){
 const free=mode<0,mission=missions[max(0,mode)]

 let {turn,dist,path}=nav,wrong=cos(loc.e.angle-a)<-.62
 let near=!free&&arrived()
 $('turn').textContent=sport?'S':free?'◇':near?'⚑':wrong?'↶':!turn?'⚑':turn.exit?'⟲':turn.angle>0?'↱':'↰'
 $('distance').textContent=free?loc.e.name||'מתחם הבורסה':near?'עצור ביעד':wrong?'הסתובב':turn&&turn.start<8?(turn.exit?'בכיכר':turn.angle>0?'פנה ימינה':'פנה שמאלה'):round(turn?.start??dist)+' מ׳'
 $('road').textContent=sport?(abs(drift)>.13?'דריפט':onPaving?'מדרכה':'ספורט · שיא '+personalBest+' קמ״ש'):free?'רמת גן':wrong?'נגד כיוון הנסיעה':turn?.exit?'יציאה '+turn.exit+' · '+turn.name:turn?.name||titles[mode]
 if(chase){
  $('turn').textContent=chase.heat
  $('distance').textContent='★'.repeat(chase.heat)+'☆'.repeat(5-chase.heat)
  $('road').textContent=chase.pinned?'תפיסה בעוד '+(3-chase.pinned).toFixed(1)+' ש׳':chase.lost?'בריחה בעוד '+(15-chase.lost).toFixed(1)+' ש׳':'במרדף · '+floor(time)+' ש׳'
  $('meter').style.width=100*clamp(chase.pinned/3+chase.lost/15,0,1)+'%'
  $('meter').style.background=chase.pinned?'#ff465e':'#51f2c7'
 }
 let w=large?min(W*.93,H*1.15):min(W*.28,H*.31,320),r=large?min(H*.91,w*1.41):w*.72,P=large?(W-w)/2:W*.023,Q=large?(H-r)/2:H-r-(window.matchMedia?.('(pointer:coarse)').matches?max(H*.08,76*W/innerWidth):H*.04)
 if(large)rect(0,0,W,H,'#0a1722')
 if(!large&&H>W)Q=min(Q,H-W*.39-r)
 if(!large){
  rect(P-6,Q-6,w+12,r+12,'#060c12',21)
  rect(P-4,Q-4,w+8,r+8,grad(Q,Q+r,'#8696a1','#242d35','#62717b'),20)
  rect(P-3,Q-3,w+6,r+6,'#0b1015',19)
 }
 c.save();c.translate(P,Q);rect(0,0,w,r,'#172633',17);c.clip()
 let scale=large?min(w/925,(r-78)/930)*zoom:w/216
 mapScale=scale
 c.save()
 if(large){c.beginPath();c.rect(0,34,w,r-65);c.clip()}
 c.translate(w*.5,large?r/2:r*.59);c.scale(scale,scale)
 if(!large){c.rotate(-a);c.translate(-x,-z)}else c.translate(-centerX,-centerZ)
 c.drawImage(baseMap,-660,-640,1200,1200)
 if(!free){c.lineCap='round';c.lineJoin='round';line(path,'#073736',8/scale);line(path,'#5df9cb',4.8/scale)}
 let used=[]
 if(large)mapAnnotations(w,r,scale,used)
 for(let [u,b,name,ang] of labels){
  if(!large&&(w<148||hypot(x-u,z-b)>98))continue
  let px=large?w/2+(u-centerX)*scale:w/2+((u-x)*cos(a)+(b-z)*sin(a))*scale
  let py=large?r/2+(b-centerZ)*scale:r*.59+((b-z)*cos(a)-(u-x)*sin(a))*scale
  if(px<26||px>w-26||py<(large?56:17)||py>r-43||hypot(x-u,z-b)*scale<30||used.some(([l,d,hw,hh])=>abs(px-l)<hw+(large?36:40)&&abs(py-d)<hh+(large?21:27)))continue
  used.push([px,py,40,23]);c.save();c.translate(u,b);let t=wrap(ang-(large?0:a));c.rotate(ang+(abs(t)>PI/2?PI:0));c.scale(1/scale,1/scale)
  c.font='bold '+(large?14:12)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;c.strokeStyle='#102331';c.strokeText(name,0,-10);c.fillStyle='#ebf5fb';c.fillText(name,0,-10);c.restore()
 }
 for(const o of patrols){
  circle(o.x,o.z,7/scale,'white')
  circle(o.x,o.z,5.4/scale,sin(time*16)>0?'#ff2645':'#0052f3')
 }
 if(!free){circle(...goal,10/scale,'white');circle(...goal,7/scale,'#00ad80')}
 c.translate(x,z);c.rotate(a);c.scale(1/scale,1/scale)
 poly([[0,-15],[-11,11],[0,7],[11,11]],'#fff');poly([[0,-10],[-7,8],[0,4],[7,8]],'#298cf6');c.restore()
 const compact=!large&&w<160
 rect(0,r-(compact?20:31),w,compact?20:31,'#0c1824ed')
 txt(chase?'ניידות · '+patrols.length:free?'רמת גן':(compact?'':titles[mode]+'  ·  ')+round(dist)+' מ׳',w*.5,r-(compact?10:15),compact?11:min(15,w/13))
 if(large){rect(0,0,w,34,'#0c1824ec');txt('מתחם הבורסה  ·  רמת גן',w/2,17,17);txt('↑ N',25,17,14,'#65f4cb')
 if(w>550)txt('רחובות לנהיגה בכחול בהיר',w-99,17,13,'#bdd7e7')
 if(w>450){let m=scale>2?25:100;line([[18,r-12],[18+m*scale,r-12]],'#fff',2);txt(m+' מ׳',18+m*scale/2,r-22,11)}}
 c.restore()
}
function resize(){let d=min(devicePixelRatio,1.65,1920/innerWidth,Math.sqrt(2350000/(innerWidth*innerHeight)));W=canvas.width=round(innerWidth*d);H=canvas.height=round(innerHeight*d);draw()}
function rear(){
 let width=min(W*.21,H*.36),height=width*.27
 c.save();c.translate(W*.61,H*.04);rect(-width*.06,-H*.05,width*.12,H*.06,'#161c20');rect(-width/2-6,-5,width+12,height+12,'#13191e',12)
 rect(-width/2,0,width,height,grad(0,height,'#9ac7d6','#e0ddcc','#67747b'),8);c.clip()
 c.translate(0,height*.43)
 let sf=width*.59, angle=a+PI,sa=sin(angle),ca=cos(angle)
 let points=(u,b)=>[(X-u)*ca+(Z-b)*sa,(u-X)*sa-(b-Z)*ca]
 function plane(arr,s){let pts=arr.map(([u,h,b])=>{let [l,d]=points(u,b);return [sf*l/max(.2,d),sf*(1.4-h)/max(.2,d),d]});if(pts.some(q=>q[2]>.2))poly(pts,s)}
 rect(-width/2,0,width,height,'#5e666b')
 rect(-width/2,0,width,height,'#acaea8')
 for(let e of physical)if(near(e,62))plane([at(e,-.6,-e.r),at(e,e.len+.6,-e.r),at(e,e.len+.6,e.r),at(e,-.6,e.r)].map(([x,z])=>[x,0,z]),'#515962')
 for(let {u,b,l,d,height,bottom} of walls)if(!bottom&&hypot(X-u,Z-b)<68&&points(u,b)[1]>1&&points(l,d)[1]>1)plane([[u,0,b],[l,0,d],[l,height,d],[u,height,b]],'#536677')
 for(let o of cars.concat(patrols)){let [l,d]=points(o.x,o.z);if(d<2||d>65||abs(l)>d||!o.police&&min(abs(o.x-x),abs(o.z-z))>7)continue
 c.save();c.translate(width/2,0);c.scale(-1,1);projectCar(c,meshes[o.type],-l,d,o.a-angle,sf,width/2,0,1.4,o.brake,160,width,false,indicator(o));if(o.police)patrolBar(-l,d,sf,width/2,0,1.4,1.69);c.restore()}
 c.restore()
}
let streetView=null,renderScale=1,frameAverage=18,samples=0,lightMode=false
// Adapt only the 3D pass. Keep text, speedometer and navigation sharp.
function adaptResolution(ms){
 if(!streetView||lightMode||ms<5||ms>230)return
 frameAverage+=.1*(ms-frameAverage)
 samples++
 // Keep one renderer for the whole drive, including slow frames.
 if(samples>=12&&frameAverage>85){
  renderScale=renderScale<=.625?.5:.625
  frameAverage=18;samples=0;return
 }
 if(samples<45)return
 samples=0
 if(frameAverage>28)renderScale=max(.5,renderScale-.125)
 else if(frameAverage<18)renderScale=min(1,renderScale+.125)
}
const cityCanvas=$('city')
function initGraphics(){
 if(typeof createStreetView!=='function')return
 try{streetView=createStreetView(cityCanvas)}catch(err){console.warn('WebGL unavailable',err);streetView=null}
}
let graphicsReady=typeof Image==='undefined'
let graphicsLoad=Promise.resolve()
if(!graphicsReady){
 const load=async name=>{
  const img=new Image()
  img.src='textures/'+name+'.webp'
  await img.decode()
  prepareSheet(name,img)
 }
 graphicsLoad=Promise.allSettled(['facades','entrances','canopies'].map(load)).then(()=>{
  initGraphics()
  graphicsReady=true
  graphicsStatus()
  if(!running)draw()
 })
}
cityCanvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lightMode=true;streetView=null;draw()})
cityCanvas.addEventListener('webglcontextrestored',()=>{initGraphics();draw()})
function draw(){
 if(!graphicsReady)return
 nav=network.route(loc,missions[max(0,mode)])
 cameraPose()
 if(large){hud();return}
 const width=min(W*.206,H*.345),height=width*.269
 const mirror=W>H*1.15?{x:round(W*.57-width/2),y:round(H*.043),width:round(width),height:round(height)}:null
 c.clearRect(0,0,W,H)
 if(streetView&&!lightMode){
  streetView(mirror,renderScale)
  if(mode>=0&&nav.dist<140){
   let [p,q,d]=proj(goal[0],3,goal[1])
   if(d>2){let r=clamp(F/d,12,33);circle(p,q,r,'#0f403e');txt('⚑',p,q,r*1.4,'#71ffce')}
  }
 }else world()
 cockpit()
 if(mirror&&streetView&&!lightMode){
  let {x,y,width:w,height:h}=mirror
  rect(x+w*.43,0,w*.14,y,'#141b1f')
  c.beginPath();c.roundRect(x+3,y+3,w-6,h-6,h*.16)
  c.strokeStyle='#131a21';c.lineWidth=14;c.stroke()
  c.strokeStyle='#596269';c.lineWidth=1.5;c.stroke()
 }else if(mirror)rear()
 hud()
}

let audio,fx,noise,voices=[],air,rolling,skid,passing,pan,started=false,last=0,paused=false,won=false,notice=0
let mute=false,silent=false,oldShift=0,nextHorn=0
try{mute=localStorage.effectsOff==='1';silent=localStorage.musicOff==='1'}catch{}
const song=$('song')
song.volume=.25
function syncSong(){
 if(!running||silent)song.pause()
 else if(song.paused)song.play().catch(()=>{})
}
function updateSoundUI(){
 $('music').setAttribute('aria-pressed',String(!silent))
 $('sound').setAttribute('aria-pressed',String(!mute))
 $('music').title=silent?'הפעל מוזיקה':'השתק מוזיקה'
 $('sound').title=mute?'הפעל צלילי נסיעה':'השתק צלילי נסיעה'
 $('waves').setAttribute('d',mute?'M17 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q6 7 0 14')
 try{localStorage.musicOff=+silent;localStorage.effectsOff=+mute}catch{}
}
updateSoundUI()
function engine(){
 if(!window.AudioContext||mute)return
 if(audio){if(audio.state!=='running')audio.resume();return}
 audio=new AudioContext()
 let comp=audio.createDynamicsCompressor();comp.threshold.value=-12;comp.connect(audio.destination)
 fx=audio.createGain();fx.connect(comp)
 noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
 let data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 function layer(freq,q,output=fx){
  let src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain()
  src.buffer=noise;src.loop=true;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.value=0
  src.connect(f).connect(g).connect(output);src.start(0,Math.random()*2)
  return {f,g:g.gain}
 }
 const tone=audio.createOscillator(),level=audio.createGain()
 tone.type='triangle';level.gain.value=0;tone.connect(level).connect(fx);tone.start()
 siren={pitch:tone.frequency,gain:level.gain}
 pan=audio.createStereoPanner();pan.connect(fx)
 air=layer(1450,.74);rolling=layer(180,.9);skid=layer(1760,5);passing=layer(440,1.1,pan)
 for(let i=0;i<5;i++){
  let o=audio.createOscillator(),g=audio.createGain()
  o.type=i===0?'triangle':'sine';g.gain.value=0;o.connect(g).connect(fx);o.start();voices.push([o.frequency,g.gain])
 }
}
function hit(freq,len,level,rough=false,delay=0){
 if(mute||!audio)return
 let t=audio.currentTime+delay,g=audio.createGain(),src
 if(rough){
  src=audio.createBufferSource();src.buffer=noise
  let f=audio.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=.74
  src.connect(f).connect(g)
 }else{
  src=audio.createOscillator();src.type='triangle';src.frequency.setValueAtTime(freq,t);src.frequency.exponentialRampToValueAtTime(freq*.28,t+len);src.connect(g)
 }
 g.connect(fx);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len);src.start(t);src.stop(t+len+.01)
}
function impact(o){
 let force=clamp(hypot(v*sin(a)-o.v*sin(o.a),v*cos(a)-o.v*cos(o.a))/18,.18,1)
 hit(138,.64,.83*force);hit(510,.42,.8*force,true);hit(1540,.34,.51*force,true,.04)
 for(let j=0;j<9;j++)hit(440+Math.random()*3100,.13+force*.24,.18*force,j%2,.06+j*j*.008)
}
function horn(){
 if(!audio||mute||audio.currentTime<nextHorn)return
 let t=audio.currentTime;nextHorn=t+.4
 for(let f of [395,493]){
  let o=audio.createOscillator(),g=audio.createGain();o.type='sawtooth';o.frequency.value=f
  o.connect(g).connect(fx);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.055,t+.025);g.gain.setTargetAtTime(0,t+.28,.028);o.start();o.stop(t+.48)
 }
}
function volume(){
 if(!running)syncSong()
 if(!audio)return
 let t=audio.currentTime,speed=min(abs(v),sport?32:21),gas=keys.ArrowUp||keys.KeyW,brake=keys.ArrowDown||keys.KeyS||keys.Space
 const set=(p,val,tau=.08)=>p.setTargetAtTime(val,t,tau)
 set(fx.gain,mute?0:1,.012)
 set(siren.gain,running&&chase?(.103/(1+chase.closest/24))*(chase.seen?1:.25):0,.04)
 if(chase)set(siren.pitch,850+320*sin(time*(chase.heat>3?8:4)),.024)
 let shift=ratio
 if(shift!==oldShift&&running)hit(96,.16,.06)
 oldShift=shift
 let freq=rpm/30+.65*sin(t*21)+.37*sin(t*36)
 voices.forEach(([p,g],i)=>{
  set(p,freq*[1,2.003,3,4.01,6][i],.105)
  set(g,running?[.085,.054,.033,.023,.011][i]*(gas?1.4:.61)*(1+.07*sin(t*17+i)):0,.045)
 })
 let near=0,side=0,approach=0
 for(let o of cars){
  let dx=o.x-x,dz=o.z-z,d=hypot(dx,dz)
  if(d>23)continue
  let relative=hypot(v*sin(a)-o.v*sin(o.a),v*cos(a)-o.v*cos(o.a))
  let loud=(1-d/23)**2*min(1,relative/14)
  if(loud>near){near=loud;side=clamp((dx*cos(a)+dz*sin(a))/6,-1,1);approach=clamp((dx*sin(a)-dz*cos(a))/8,-1,1)}
 }
 set(pan.pan,side);set(passing.f.frequency,440+approach*160)
 set(passing.g,running?near*.44:0)
 set(air.g,running?.095*(speed/21)**1.6:0)
 set(rolling.g,running?.014+speed*.011:0);set(rolling.f.frequency,105+speed*9)
 set(skid.g,running&&speed>5&&(keys.Space||abs(lateralG)>.58)?min(.14,speed*.008):0,.035)
 set(skid.f.frequency,1080+speed*54+70*sin(t*32))
}
$('sound').onclick=()=>{mute=!mute;updateSoundUI();if(!mute)engine();volume()}
$('music').onclick=()=>{silent=!silent;updateSoundUI();syncSong()}
function begin(){if(!graphicsReady||$('menu').open||large||showroom.open||!meshes.some(Boolean))return;engine();running=started=true;syncSong();$('tip').style.display='none'}
function graphicsStatus(){
 $('graphics').hidden=!streetView||!paused
 $('graphics').textContent=lightMode?'מעבר לתלת־ממד':'מעבר לתצוגה קלה'
 $('build').textContent='v5 · '+(!graphicsReady?'…':streetView&&!lightMode?'WebGL':'Canvas')
}
$('graphics').onclick=()=>{
 if(!streetView||!paused)return
 lightMode=!lightMode
 graphicsStatus();draw()
}
function menu(title,message,kind){
 running=false;keys={};volume();paused=kind===0;won=kind===1
 $('heading').textContent=title;$('msg').innerHTML=message
 $('pursuit').textContent=chase?'יציאה מהמרדף':'מרדף משטרתי · C'
 $('go').textContent=chase&&!paused?'מרדף חדש':paused?'המשך':won?'המשימה הבאה':'נסה שוב'
 $('sport').textContent=sport&&!chase?'חזרה למשימות':'מצב ספורט · P'
 $('free').hidden=sport
 $('reset').hidden=!paused;$('free').textContent=mode<0?'חזרה למשימות':'נהיגה חופשית'
 graphicsStatus()
 $('menu').showModal()
}
function restart(n,sportDrive=false,pursuit=false){
 chase=null;patrols.length=0
 $('nav').classList.toggle('pursuit',pursuit)
 sport=sportDrive;drift=0;onPaving=false;personalBest=0
 $('slide').hidden=!sport
 $('nav').classList.toggle('sport',sport)
 $('menu').close();mode=n;goal=targets[max(n,0)];origin();v=steer=time=look=throttle=pedal=pitch=lateralG=ratio=oldShift=0;rpm=820;gear=1;keys={};large=false;started=running=false;notice=0
 traffic()
 if(pursuit)startPursuit()
 $('tip').innerHTML=chase?'<kbd>↑</kbd> ברח מהניידות · 15 שניות מחוץ לטווח הראייה':sport?'<kbd>↑</kbd> ספורט · רווח ופנייה לדריפט':n<0?'<kbd>↑</kbd> נהיגה חופשית':'<kbd>↑</kbd> התחל בנסיעה ל'+titles[n];$('tip').style.display='';draw()
}
$('go').onclick=()=>{if(paused){$('menu').close();if(started)begin()}else if(chase)restart(-1,true,true);else restart(won?(mode+1)%3:mode)}
$('reset').onclick=()=>restart(mode,sport,!!chase)
$('free').onclick=()=>restart(mode<0?0:-1)
$('menu').oncancel=e=>{e.preventDefault();if(paused)$('go').click()}
$('pause').onclick=()=>{if(large)$('map').click();menu('הפסקה',(chase?'צא מטווח הראייה למשך 15 שניות כדי לברוח.<br>אם תישאר כמעט בלי תנועה ליד ניידת במשך 3 שניות תיתפס.<br>רווח ופנייה לדריפט · C לחזרה למשימות':sport?'ספורט · נהיגה חופשית עד 200 קמ״ש<br>רווח תוך כדי פנייה לדריפט. התנגשויות מאטות אותך.':'הגע ליעד המסומן ועצור בשטח הירוק בלי להתנגש במכוניות.')+'<br><br>חצים או WASD לנהיגה ולבלימה<br>R להחלפת כיוון בעמידה · רווח לבלם יד<br>H לצפירה · Q ו־E למבט לצדדים · M למפה מלאה<br>אפשר לגרור ולהגדיל את המפה. הרחובות הבהירים פתוחים לנהיגה.<br>Esc להשהיה או להמשך',0)}
$('map').onclick=()=>{large=!large;zoom=1;centerX=-70;centerZ=-20
 document.body.classList.toggle('explore',large);keys={};running=started&&!large;syncSong();volume();$('tip').style.visibility=large?'hidden':'';draw()}
function zoomBy(factor,offsetX=0,offsetZ=0){
 const old=zoom
 zoom=clamp(zoom*factor,1,5)
 // Preserve the map point under the wheel cursor, including on Retina.
 const delta=(1-old/zoom)/mapScale
 centerX=clamp(centerX+offsetX*delta,-460,360)
 centerZ=clamp(centerZ+offsetZ*delta,-440,410)
 if(zoom===1){centerX=-70;centerZ=-20}
 hud()
}
$('plus').onclick=()=>zoomBy(1.35)
$('minus').onclick=()=>zoomBy(1/1.35)
$('closeMap').onclick=()=>$('map').click()
canvas.onwheel=e=>{if(large){e.preventDefault();zoomBy(e.deltaY<0?1.2:1/1.2,W*(e.clientX/innerWidth-.5),H*(e.clientY/innerHeight-.5))}}
let drag=null
canvas.onpointerdown=e=>{if(large){drag=[e.clientX,e.clientY,centerX,centerZ];canvas.setPointerCapture(e.pointerId)}}
canvas.onpointermove=e=>{
 if(!large||!drag)return
 let k=W/innerWidth/mapScale
 centerX=clamp(drag[2]-(e.clientX-drag[0])*k,-460,360)
 centerZ=clamp(drag[3]-(e.clientY-drag[1])*k,-440,410)
 hud()
}
canvas.onlostpointercapture=()=>drag=null
function reverse(){if(abs(v)<.6){gear*=-1;v=throttle=pedal=0;begin();hit(225,.13,.092,true)}}
$('rev').onclick=reverse
onkeydown=e=>{
 if(showroom.open)return
 if(e.code==="KeyG"&&!$("menu").open)return $("garage").click()
 if($('menu').open)return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyM'||large&&e.code==='Escape')return $('map').click()
 if(e.code==='Escape'){e.preventDefault();return $('pause').click()}
 if(large)return
 if(e.code==='KeyC')return togglePursuit()
 if(e.code==='KeyP')return toggleSport()
 if(e.code==='KeyH'){begin();horn();return}
 if(e.code==='KeyR')return reverse()
 if(/^(Arrow|Key[WASDQE]|Space)/.test(e.code)){keys[e.code]=true;begin()}
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};if(running)$('pause').click()}
for(let el of document.querySelectorAll('[data-k]')){
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);keys[el.dataset.k]=true;begin()}
 el.onlostpointercapture=()=>keys[el.dataset.k]=false
}
function collision(o){
 let dx=x-o.x,dz=z-o.z
 if(abs(dx)>5||abs(dz)>5)return false
 let w=specs[o.type][1]*.458,h=specs[o.type][3]*.49
 for(let angle of [a,o.a]){
 let l=cos(angle),m=sin(angle),A=abs(cos(a-o.a)),B=abs(sin(a-o.a))
 let ew=angle===a?.91+w*A+h*B:w+.91*A+2.09*B
 let eh=angle===a?2.09+h*A+w*B:h+2.09*A+.91*B
 if(abs(dx*l+dz*m)>ew||abs(dx*m-dz*l)>eh)return false
 }
 return true
}
// Sport is free drive with its own handling. Keep the normal curb solver intact.
let sport=false,drift=0,onPaving=false,personalBest=0
function toggleSport(){restart(sport&&!chase?0:-1,!sport||!!chase)}
$('pursuit').onclick=togglePursuit
$('sport').onclick=toggleSport
function sportSurface(u,b){
 // Use the visible asphalt boundary, including the gaps between lane buffers.
 let asphalt=false,d2=2.8**2,edge
 for(const k of curbBands.get(floor(b/10))||[]){
  const dx=u-k.x,dz=b-k.z
  if((k.z>b)!==(k.z+k.dz*k.len>b)&&dx<dz*k.dx/k.dz)asphalt=!asphalt
  const t=clamp(dx*k.dx+dz*k.dz,0,k.len)
  const dist=(dx-t*k.dx)**2+(dz-t*k.dz)**2
  if(dist<d2){d2=dist;edge=k}
 }
 if(asphalt)return 0
 if(!edge||!outsideBuildings(u,b,1.15)||bays.some(o=>!o.empty&&parkedNear(o,u,b,.75)))return -1
 return 1
}
function sportMove(dx,dz){
 const count=Math.ceil(hypot(dx,dz)/.32)
 for(let i=0;i<count;i++){
  const u=x+dx/count,b=z+dz/count,surface=sportSurface(u,b)
  if(surface<0){
   // Follow the nearest curb at the edge of the playable strip.
   let best=Infinity,tangent
   for(const k of curbBands.get(floor(z/10))||[]){
    const t=clamp((x-k.x)*k.dx+(z-k.z)*k.dz,0,k.len)
    const d=(x-k.x-t*k.dx)**2+(z-k.z-t*k.dz)**2
    if(d<best){best=d;tangent=k}
   }
   let nx,nz
   if(tangent){
    nx=-tangent.dz;nz=tangent.dx
    if(nx*dx+nz*dz>0){nx=-nx;nz=-nz}
    const slide=(dx*tangent.dx+dz*tangent.dz)/count
    const px=x+slide*tangent.dx,pz=z+slide*tangent.dz
    if(abs(slide)>.001&&sportSurface(px,pz)>=0){
     x=px;z=pz;return {nx,nz}
    }
   }
   // A parked car or wall can block the tangent as well.
   return {nx:-dx/hypot(dx,dz),nz:-dz/hypot(dx,dz)}
  }
  if(surface&&!onPaving)hit(95,.12,.12,true)
  onPaving=!!surface;x=u;z=b
 }
}
function sportContact(o,dt){
 // place() has just evaluated the traffic path. Apply a temporary deflection
 // relative to that path, then let the car settle back into its lane.
 if(o.bump){
  const p=o.bump
  p.age+=dt
  const weight=(1-Math.exp(-18*p.age))*Math.exp(-1.55*p.age)
  o.x+=p.dx*weight;o.z+=p.dz*weight;o.a+=p.spin*weight
  if(p.age>3)delete o.bump
 }
 if(!collision(o)||o.bump?.age<.85)return
 const side=(o.x-x)*cos(a)+(o.z-z)*sin(a)>=0?1:-1
 const force=clamp(hypot(v*sin(a)-o.v*sin(o.a),v*cos(a)-o.v*cos(o.a))/32,.18,1)
 impact(o)
 const push=side*(1.6+force*1.8)
 o.bump={age:0,dx:push*cos(a)+gear*force*sin(a),dz:push*sin(a)-gear*force*cos(a),spin:side*force*.85}
 o.v*=.62
 v*=.84-.26*force
 a-=side*gear*(.036+.09*force)
 sportMove(-side*.32*cos(a),-side*.32*sin(a))
}
// Kinematic bicycle model at the centre of the car. SI units throughout.
// Pedal pressure and wheel angle are continuous even with binary keyboard input.
let throttle=0,pedal=0,lateralG=0,pitch=0,rpm=820,ratio=0
function settle(value,target,rate,dt){
 return value+(target-value)*(1-Math.exp(-rate*dt))
}
function drivePlayer(dt){
 const sliding=sport&&gear>0&&keys.Space&&v>6&&(keys.ArrowLeft||keys.ArrowRight||keys.KeyA||keys.KeyD)
 const brake=keys.ArrowDown||keys.KeyS||(keys.Space&&!sliding)
 const gas=!brake&&(keys.ArrowUp||keys.KeyW)
 const dir=Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA))
 const speed=abs(v),wheelbase=2.68
 throttle=settle(throttle,gas?1:0,gas?6:13,dt)
 pedal=settle(pedal,brake?1:0,brake?13:19,dt)
 const resistance=.32+.019*speed+.0022*speed*speed
 const thrust=gear<0?2.9:sport?14.8-.064*speed:3.95/(1+.039*speed)
 const acc=thrust*throttle-resistance-pedal*(sport?19:keys.Space?9.4:7.1)-(sliding?8:0)-(sport&&onPaving?speed*1.12:0)
 const nextSpeed=clamp(speed+acc*dt,0,gear<0?5:sport?200/3.6:21)
 // Limit lateral acceleration at speed, while keeping full lock for parking.
 const lock=min(.595,Math.atan(wheelbase*(sport?(sliding?29:15):6.25)/max(1,speed*speed)))
 const rate=sport?9:dir===0?9:dir*steer<0?9.5:4.8
 steer=settle(steer,dir*lock,rate,dt)
 if(abs(steer)<.0001)steer=0
 const tan=Math.tan(steer),slip=Math.atan(.46*tan)
 const travel=gear*(speed+nextSpeed)*.5*dt
 const yaw=travel*cos(slip)*tan/wheelbase
 if(sport)drift=settle(drift,sliding?dir*min(.65,speed*.024):0,sliding?5:4.6,dt)
 const direction=a+.5*yaw+slip-drift
 const contact=(sport?sportMove:moveAlongCurbs)(sin(direction)*travel,-cos(direction)*travel)
 a+=yaw
 v=gear*nextSpeed
 if(sport)personalBest=max(personalBest,round(abs(v)*3.6))
 if(contact){
  const {nx,nz}=contact
  const inward=clamp(gear*(nz*cos(direction)-nx*sin(direction)),0,1)
  const side=gear*(nx*cos(a)+nz*sin(a))
  // Align with a glancing edge. At a square impact the steering input
  // chooses the exit even from rest, without changing gear or cutting gas.
  const assisted=gas&&dir&&inward>.85
  const turn=assisted?dir*gear:abs(side)>.08?Math.sign(side):0
  a+=turn*min(Math.asin(inward),dt*(assisted?1.65:.95))
  v*=Math.exp(-dt*8*inward**2)
  if(sport)drift=0
  if(inward>.97)v=dir?gear*min(abs(v),.5):0
  if(speed*inward>1.2&&time>=notice){
   hit(104,.13,.07,true);notice=time+.85
  }
 }
 const preferred=mode<0?null:missions[mode].next[loc.e.id]
 loc=match(x,z,a,loc.e,preferred)
 look=settle(look,((keys.KeyE?1:0)-(keys.KeyQ?1:0))*1.1,9,dt)
 lateralG=settle(lateralG,clamp(v*yaw/(dt*9.81),-.72,.72),6,dt)
 pitch=settle(pitch,clamp(gear*(abs(v)-speed)/dt,-7,4),5,dt)
 const actualSpeed=abs(v)
 if(sport&&gear>0){
  const shifts=[12,21,31,42,51]
  if(actualSpeed>shifts[ratio])ratio++
  else if(ratio&&actualSpeed<shifts[ratio-1]-3)ratio--
  rpm=settle(rpm,850+actualSpeed*[445,267,185,139,114,102][ratio]+throttle*520,10,dt)
  return
 }
 if(gear<0)ratio=0
 else if(ratio<2&&actualSpeed>[7.6,14][ratio])ratio++
 else if(ratio>0&&actualSpeed<[0,6,11.8][ratio])ratio--
 rpm=settle(rpm,max(820,750+actualSpeed*[350,205,143][ratio]+throttle*360),8,dt)
}
function tick(dt){
 time+=dt
 drivePlayer(dt)
 driveAI(dt)
 if(sport)for(const o of cars)sportContact(o,dt)
 if(chase&&pursuitStep(dt))return
 let crash=!sport&&cars.find(collision);if(crash){impact(crash);menu('התנגשת ברכב','הנסיעה הסתיימה אחרי '+round(time)+' שניות. נסה לשמור מרחק ולבלום לפני הצומת.',2);return}
 let near=mode>=0&&arrived()
 if(near&&abs(v)<.45){menu('הגעת ליעד!',titles[mode]+' · '+round(time)+' שניות ללא התנגשות.<br>היעד הבא הוא '+titles[(mode+1)%3],1);return}
 $('tip').style.display=near||time<notice?'flex':'none'
 if(near||time<notice)$('tip').textContent=near?'בלום עד עצירה':'המשך ללחוץ על הגז ופנה לכיוון הכביש'
}
function frame(now){
 let dt=min(.225,(now-last)/1000);last=now
 if(running){adaptResolution(dt*1000);while(dt>0&&running){tick(min(dt,.016));dt-=.016}draw();volume()}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
let chosen=0,yaw=PI+.72
const showroom=$('showroom'),spin=$('spin'),studio=spin.getContext('2d')
function exhibit(){
 const m=meshes[chosen]
 $('modelName').textContent=specs[chosen][6]+' · '+(chosen+1)+'/6'
 $('credit').href='https://mint.gg/free-3d-models/'+specs[chosen][0]
 studio.clearRect(0,0,1040,490)
 if(!m)return
 studio.save();studio.translate(520,360)
 studio.scale(210+210*abs(sin(yaw)),63)
 let g=studio.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,'#05121dcc');g.addColorStop(.7,'#0c162178');g.addColorStop(1,'#152c4000')
 studio.fillStyle=g;studio.fillRect(-1,-1,2,2);studio.restore()
 for(let sx of [-1,1])for(let sz of [-1,1]){
  let wx=m.width*.4*sx,wz=m.length*.31*sz,scale=1560/(9.1-wx*sin(yaw)-wz*cos(yaw))
  let px=520+scale*(wx*cos(yaw)-wz*sin(yaw)),py=116+scale*1.36
  studio.save();studio.translate(px,py-3);studio.scale(61,12)
  let sh=studio.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,'#05101acd');sh.addColorStop(1,'#05101a00')
  studio.fillStyle=sh;studio.fillRect(-1,-1,2,2);studio.restore()
 }
 projectCar(studio,m,0,9.1,yaw,1560,520,116,1.36,false,1000,1040)
}
$('garage').onclick=()=>{
 if(large)$('map').click()
 running=false;keys={};volume();showroom.showModal();exhibit()
}
showroom.onclose=()=>{if(started)begin()}
$('leave').onclick=()=>showroom.close()
$('next').onclick=()=>{chosen=(chosen+1)%6;exhibit()}
$('prev').onclick=()=>{chosen=(chosen+5)%6;exhibit()}
spin.onpointerdown=e=>{spin.setPointerCapture(e.pointerId);spin.style.cursor='grabbing'}
spin.onpointermove=e=>{if(spin.hasPointerCapture(e.pointerId)){yaw+=e.movementX*6/spin.clientWidth;exhibit()}}
spin.onlostpointercapture=()=>spin.style.cursor='grab'
showroom.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){yaw+=e.key==='ArrowLeft'?-.14:.14;exhibit()}}
traffic();onresize=resize;resize()
const openingTip=$('tip').innerHTML
$('tip').textContent='טוען את הרכבים…'
Promise.allSettled(specs.map(async(_,i)=>{
 await Promise.all([loadMesh(i),graphicsLoad])
 if(!$('loading').hidden){
  if(!started)$('tip').innerHTML=openingTip
  $('loading').hidden=true
 }
 if(showroom.open)exhibit()
})).then(()=>{if(!running)draw();if(!meshes.some(Boolean))$('loading').textContent='טעינת הרכבים נכשלה · רענן את הדף'})
