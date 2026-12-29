'use strict'
let chase=null,siren=null
const patrols=[],junctions=district.points.map(()=>[])
for(const e of network.edges){
 junctions[e.from].push([e.to,e.len])
 if(e.one)junctions[e.to].push([e.from,e.len])
}
function patrol(u,b,heading){
 return {police:true,id:patrols.length,type:4,x:u,z:b,a:heading,v:0,plan:[],nextPlan:0}
}
function startPursuit(){
 chase={heat:1,lost:0,pinned:0,seen:true,last:[x,z],heading:a,nextCall:15,closest:14}
 patrols.push(patrol(x-14*sin(a),z+14*cos(a),a))
}
function togglePursuit(){restart(chase?0:-1,!chase,!chase)}
function sight(o,u,b,range=115){
 const dx=u-o.x,dz=b-o.z,length=hypot(dx,dz)
 if(length>range)return false
 for(const block of footprints){
  if(block.right<min(o.x,u)||block.left>max(o.x,u)||block.north>max(o.z,b)||block.south<min(o.z,b))continue
  let [px,pz]=block.ring.at(-1)
  for(const [qx,qz] of block.ring){
   const ex=qx-px,ez=qz-pz,det=dx*ez-dz*ex
   if(abs(det)>.00001){
    const t=((px-o.x)*ez-(pz-o.z)*ex)/det,s=((px-o.x)*dz-(pz-o.z)*dx)/det
    if(t>0&&t<1&&s>=0&&s<=1)return false
   }
   px=qx;pz=qz
  }
 }
 return true
}
// Pursuit vehicles may use either direction on a street. Route over actual
// junctions, projecting the two ends onto their nearest road segments.
function patrolRoute(o,u,b){
 const src=match(o.x,o.z,o.a),dst=match(u,b,chase.heading)
 const end=at(dst.e,dst.s)
 if(src.e===dst.e)return [end]
 const costs=new Float64Array(junctions.length).fill(Infinity),prev=new Int32Array(junctions.length).fill(-1)
 const queue=[src.e.from,src.e.to]
 costs[src.e.from]=src.s;costs[src.e.to]=src.e.len-src.s
 for(let j=0;j<queue.length;j++){
  const i=queue[j]
  for(const [k,w] of junctions[i]){
   const d=costs[i]+w
   if(d<costs[k]){costs[k]=d;prev[k]=i;queue.push(k)}
  }
 }
 let i=costs[dst.e.from]+dst.s<costs[dst.e.to]+dst.e.len-dst.s?dst.e.from:dst.e.to
 const route=[end]
 if(!Number.isFinite(costs[i]))return [at(src.e,src.e.len*.5)]
 for(;i>=0;i=prev[i])route.push(district.points[i])
 return route.reverse()
}
function interceptPoint(metres){
 let [u,b]=chase.last,angle=chase.heading
 for(let n=0;n<metres;n+=5){
  const m=match(u+5*sin(angle),b-5*cos(angle),angle)
  if(m.clear< -3)break
  const next=at(m.e,m.s)
  if(hypot(next[0]-u,next[1]-b)<.5)break
  ;[u,b]=next
  angle=m.e.angle+(cos(angle-m.e.angle)<0?PI:0)
 }
 return [u,b]
}
function reinforcement(){
 const [u,b]=interceptPoint(92)
 let best=Infinity,spawn
 for(const e of physical){
  const [px,pz]=at(e,e.len*.5),d=hypot(px-x,pz-z)
  if(d<76||d>235||e.len<7)continue
  const front=(px-x)*sin(a)-(pz-z)*cos(a)
  if(front>0&&d<160&&sight({x:px,z:pz},x,z,160))continue
  const score=hypot(px-u,pz-b)+abs(d-138)*.42
  if(score>=best||sportSurface(px,pz)!==0||[...patrols,...cars].some(o=>hypot(px-o.x,pz-o.z)<10))continue
  best=score;spawn=patrol(px,pz,e.angle+(e.dx*(x-px)+e.dz*(z-pz)<0?PI:0))
 }
 if(spawn)patrols.push(spawn)
}
function drivePatrol(o,dt){
 const gap=hypot(x-o.x,z-o.z),close=gap<40&&sight(o,x,z)
 if(time>=o.nextPlan){
  o.nextPlan=time+.38
  const lead=o.id===2?66:o.id%2?36:0
  const target=lead&&chase.seen&&gap>32?interceptPoint(lead):chase.last
  o.plan=patrolRoute(o,...target)
  o.block=o.id===2&&gap>24&&chase.seen&&hypot(o.x-target[0],o.z-target[1])<9
 }
 const range=p=>hypot(p[0]-o.x,p[1]-o.z)
 while(o.plan.length>1&&range(o.plan[0])<min(6,2+o.v*.14))o.plan.shift()
 const [u,b]=close&&!o.block?[x,z]:o.plan[0]
 const dist=hypot(u-o.x,b-o.z)
 let turn=wrap(Math.atan2(u-o.x,o.z-b)-o.a)
 let limit=min(33+chase.heat*3.8,close?max(0,(gap-4.2)*3+v*cos(a-o.a)):o.plan.length===1?dist*2:48)
 if(o.block){limit=0;turn=wrap(chase.heading+PI/2-o.a)}
 if(abs(turn)>.38)limit=min(limit,9/abs(turn))
 if(o.plan.length>1&&!close){
  const [l,d]=o.plan[1]
  if(abs(wrap(Math.atan2(l-u,b-d)-o.a))>.5)limit=min(limit,Math.sqrt(36+24*dist))
 }
 // Pass a slower car on the clear side, otherwise brake behind it.
 if(!close&&!o.block)for(const car of cars){
  const dx=car.x-o.x,dz=car.z-o.z
  if(abs(dx)>21||abs(dz)>21)continue
  const ahead=dx*sin(o.a)-dz*cos(o.a),side=dx*cos(o.a)+dz*sin(o.a)
  if(ahead<0||ahead>min(20,6+o.v*.65)||abs(side)>2.25)continue
  const shift=side>0?-2.6:2.6
  if(sportSurface(car.x+shift*cos(o.a),car.z+shift*sin(o.a))===0){
   turn=clamp(turn+Math.atan2(shift,max(3,ahead)),-.8,.8)
  }else limit=min(limit,max(0,(ahead-5)*2))
  break
 }
 for(const q of patrols)if(q!==o&&hypot(q.x-o.x,q.z-o.z)<5&&(q.x-o.x)*sin(o.a)-(q.z-o.z)*cos(o.a)>0)limit=0
 o.brake=limit<o.v-1
 o.v=clamp(limit,max(0,o.v-dt*22),o.v+dt*(9+chase.heat))
 const yaw=dt*min(2.45,29/max(1,o.v))
 o.a+=clamp(turn,-yaw,yaw)
 // Leave a bumper gap when boxing in a stopped player. The player
 // can still ram a roadblock and knock it aside using sport physics.
 if(close&&!o.block&&abs(v)<2)o.v=min(o.v,max(0,(gap-4.8)/dt))
 const travel=o.v*dt*max(0,cos(turn))
 const px=o.x+sin(o.a)*travel,pz=o.z-cos(o.a)*travel
 if(sportSurface(px,pz)>=0){o.x=px;o.z=pz;o.stuck=0}
 else{
  o.v=0;o.stuck=(o.stuck||0)+dt
  const road=match(o.x,o.z,o.a)
  if(o.stuck<=dt)o.plan.unshift(at(road.e,road.s))
  if(o.stuck>.5){
   const [rx,rz]=at(road.e,road.s)
   const recovery=Math.atan2(rx-o.x,o.z-rz)
   o.a+=clamp(wrap(recovery-o.a),-dt*4,dt*4)
   o.x+=sin(recovery)*dt*2;o.z-=cos(recovery)*dt*2
  }
 }
 // The impact displacement is relative to the patrol's continuous route.
 o.pathX=o.x;o.pathZ=o.z;o.heading=o.a
 sportContact(o,dt)
}
function pursuitStep(dt){
 let seen=false,held=false,nearest=Infinity
 for(const o of patrols){
  const d=hypot(o.x-x,o.z-z)
  nearest=min(nearest,d)
  if(sight(o,x,z)){seen=true;if(d<6.5&&abs(v)<1.6)held=true}
 }
 chase.closest=nearest;chase.seen=seen
 if(seen){chase.last=[x,z];chase.heading=a;chase.lost=0}
 else chase.lost+=dt
 chase.pinned=held?chase.pinned+dt:0
 if(chase.lost>=15||chase.pinned>=3){
  const escaped=chase.lost>=15
  menu(escaped?'הצלחת לברוח!':'נתפסת!',round(time)+' שניות במרדף · '+personalBest+' קמ״ש בשיא<br>רמת מבוקשות '+chase.heat+' מתוך 5',escaped?1:2)
  return true
 }
 if(seen&&time>=chase.nextCall&&chase.heat<5){
  chase.heat++;chase.nextCall=time+15
 }
 if(patrols.length<chase.heat&&time>=(chase.retry||0)){
  reinforcement();chase.retry=time+2
 }
 for(const o of patrols){
  if(o.pathX!==undefined){o.x=o.pathX;o.z=o.pathZ;o.a=o.heading}
  drivePatrol(o,dt)
 }
 return false
}
function patrolBar(l,d,f,cx,cy,eye,height){
 const s=f/d,px=cx+l*s,py=cy+(eye-height-.09)*s,w=max(3,s*.62)
 rect(px-w,py-w*.17,w*2,w*.37,'#0b1934')
 for(const sign of [-1,1]){
  const lit=sign*sin(time*16)>0
  const color=sign<0?'#1679ff':'#ff263b'
  c.save();c.shadowColor=color;c.shadowBlur=lit?min(22,w):0
  rect(px+sign*w*.56-w*.39,py-w*.15,w*.78,max(2,w*.29),lit?'#ffffff':color)
  c.restore()
 }
}
