'use strict'
// Only AI traffic uses this subset. Preserve the directed graph for navigation.
// Exclude immediate reversals and the feeders of dead ends that would force
// them. A U-turn around an island still works via its successive curved links.
function trafficGraph(edges){
 const incoming=new Map()
 for(const e of edges)incoming.set(e.to,(incoming.get(e.to)||0)+1)
 for(const e of edges)e.crossing=incoming.get(e.to)>1
 const options=edges.map(e=>e.next.map(i=>edges[i]).filter(f=>abs(wrap(f.angle-e.angle))<1.88))
 let changed
 do{
  changed=false
  for(let row of options)for(let j=row.length-1;j>=0;j--){
   if(!options[row[j].id].length){row.splice(j,1);changed=true}
  }
 }while(changed)
 for(let i=0;i<edges.length;i++)options[i].sort((p,q)=>
  abs(wrap(p.angle-edges[i].angle))-abs(wrap(q.angle-edges[i].angle)))
 return options
}

function planLink(o,e,start){
 const options=trafficOptions[e.id]
 const next=options.length===1||(!e.name.startsWith('כיכר')&&rnd()<.65)?options[0]:pick(options)
 const turn=wrap(next.angle-e.angle)
 // Stay in the centre of a lane, including even lane counts on one-way roads.
 const lanes=e.name==='היצירה'&&e.one&&e.len>100?2:e.lanes
 const offset=!e.one?min(1.86,e.r/2):lanes%2?0:e.r/lanes
 o.links.push({e,next,start,end:start+e.len,offset,turn})
}

// Filter the lane centre over a fixed distance, independent of frame rate and
// OSM node spacing. Retain the approach until its last sample has left the window.
const pathStep=.5,halfWindow=25
const weights=Array.from({length:2*halfWindow+1},(_,i)=>Math.exp(-.5*((i-halfWindow)/8.4)**2))
const weightSum=weights.reduce((a,b)=>a+b)
function pathPoint(o,t){
 const links=o.links
 while(links[0].end<t-halfWindow*pathStep)links.shift()
 while(links.at(-1).end<t+halfWindow*pathStep+1){
  const {next,end}=links.at(-1)
  planLink(o,next,end)
 }
 let i=0,x=0,z=0,dx=0,dz=0,offset=0,link
 for(let j=-halfWindow;j<=halfWindow;j++){
  const sample=t+j*pathStep
  while(sample>links[i].end)i++
  const {e,start}=links[i],w=weights[j+halfWindow]
  x+=(e.x+(sample-start)*e.dx)*w
  z+=(e.z+(sample-start)*e.dz)*w
  dx+=e.dx*w;dz+=e.dz*w;offset+=links[i].offset*w
  if(j===0)link=links[i]
 }
 // Rotate the lane displacement with the filtered tangent. This avoids a
 // discontinuity at the shared endpoint of two offset line segments.
 const lateral=offset/weightSum
 return {x:(x-dz*lateral)/weightSum,z:(z+dx*lateral)/weightSum,link}
}
// Round tight inside lanes a second time in physical metres. At a sharp
// junction, equal steps along the map can be only centimetres apart on the
// inside lane. Filtering by actual arc length keeps the turning radius usable.
function roundedPoint(o){
 const samples=o.samples??=[]
 if(!samples.length){
  const first=pathPoint(o,o.cursor)
  first.arc=0;samples.push(first);o.arc=0
 }
 while(samples.at(-1).arc<o.arc+7){
  const previous=samples.at(-1)
  o.cursor+=pathStep
  const next=pathPoint(o,o.cursor)
  next.arc=previous.arc+hypot(next.x-previous.x,next.z-previous.z)
  samples.push(next)
 }
 while(samples[1].arc<o.arc-7)samples.shift()
 let x=0,z=0,total=0,closest=samples[0]
 for(let i=1;i<samples.length;i++){
  const p=samples[i-1],q=samples[i]
  const d=(p.arc+q.arc)*.5-o.arc
  const w=Math.exp(-d*d/10)*(q.arc-p.arc)
  x+=(p.x+q.x)*.5*w;z+=(p.z+q.z)*.5*w;total+=w
  if(abs(q.arc-o.arc)<abs(closest.arc-o.arc))closest=q
 }
 o.arc+=pathStep
 return {x:x/total,z:z/total,link:closest.link}
}
function extendPath(o){
 const path=o.path
 while(!path.length||path.at(-1).s<o.s+48){
  const p=roundedPoint(o)
  const last=path.at(-1)
  if(last){
   const length=hypot(p.x-last.x,p.z-last.z)
   if(length<.025)continue
   p.s=last.s+length
   const heading=Math.atan2(p.x-last.x,last.z-p.z)
   p.a=heading
   const prev=path.at(-2)
   if(prev){
    const delta=wrap(heading-last.a)
    last.a+=delta*.5
    last.curve=delta*2/(p.s-prev.s)
   }else last.a=heading
   if(last.link!==p.link){
    const {e,turn}=last.link
    const exit=p.link.e
    if(e.signal||e.crossing||abs(turn)>.53||exit.prev.length>1)o.events.push({s:(last.s+p.s)*.5,e,turn,exit})
   }
  }else{p.s=0;p.a=p.link.e.angle}
  p.curve=0
  path.push(p)
 }
}
function place(o){
 const path=o.path
 while(path[1].s<=o.s)path.shift()
 while(o.events.length&&o.events[0].s<o.s-3)o.events.shift()
 if(path.at(-1).s<o.s+35)extendPath(o)
 const p=path[0],q=path[1],u=(o.s-p.s)/(q.s-p.s)
 o.x=p.x+(q.x-p.x)*u
 o.z=p.z+(q.z-p.z)*u
 o.a=p.a+wrap(q.a-p.a)*u
 const turn=o.events.find(ev=>ev.s-o.s<min(22,7+o.v*1.7)&&abs(ev.turn)>.53)
 o.indicator=turn?Math.sign(turn.turn):0
}
function indicator(o){
 return o.indicator&&(time+.137*o.id)%.78<.39?o.indicator:0
}
function spawn(e,t,type){
 if(!trafficOptions[e.id].length)return
 const o={cursor:t,links:[],s:0,path:[],events:[],v:5,type,id:cars.length,brake:false}
 planLink(o,e,0);extendPath(o);place(o)
 o.v=min(o.v,curveLimit(o))
 if(cars.some(q=>hypot(q.x-o.x,q.z-o.z)<8))return
 cars.push(o)
}
function traffic(){
 cars=[]
 spawn(edges[district.start],39,0)
 for(const [id,s,type] of [[361,10,4],[662,20,1]]){
  const e=edges[id]
  if(e?.name==='ביאליק'&&e.len>s)spawn(e,s,type)
 }
 for(let e of edges){
  if(e.len<14||rnd()>.42||e.id===district.start)continue
  let [u,b]=at(e,e.len*.4)
  if(hypot(u-x,b-z)<35||cars.some(o=>hypot(u-o.x,b-o.z)<23))continue
  spawn(e,e.len*.4,floor(rnd()*6))
 }
}

// Project the obstacle onto the upcoming curve, rather than extending a
// straight ray through a bend and braking for cars on an adjacent street.
function followingLimit(o,u,b,q,limit){
 const dx=u-o.x,dz=b-o.z
 if(abs(dx)>31||abs(dz)>31)return limit
 const forward=dx*sin(o.a)-dz*cos(o.a)
 if(forward<=0)return limit
 let best=2.32**2,gap=Infinity,angle=o.a
 const pts=o.path
 for(let j=0;j+4<pts.length;j+=4){
  const p=pts[j],r=pts[j+4]
  if(p.s-o.s>29)break
  const vx=r.x-p.x,vz=r.z-p.z
  const k=clamp(((u-p.x)*vx+(b-p.z)*vz)/max(.001,vx*vx+vz*vz),0,1)
  const d=(u-p.x-vx*k)**2+(b-p.z-vz*k)**2
  if(d<best){best=d;gap=p.s+(r.s-p.s)*k-o.s;angle=p.a}
 }
 if(gap===Infinity)return limit
 const facing=cos((q?q.a:a)-angle)
 if(q&&facing<.55){
  const other=-dx*sin(q.a)+dz*cos(q.a)
  if(facing<-.75&&best>1.55**2)return limit
  if(q.v>.25&&other>0&&(forward<other-.25||abs(forward-other)<=.25&&o.id<q.id))return limit
 }
 if(q&&q.v>.25&&facing>=.55&&-dx*sin(q.a)+dz*cos(q.a)>0&&o.id<q.id)return limit
 const leader=max(0,(q?q.v:v)*facing)
 const space=gap-5.9
 if(space<0)return 0
 return min(limit,Math.sqrt(leader*leader+6*space),space/1.15+leader*.36)
}
// Competing approaches to a shared exit must agree on who enters first.
// Reserve the merge before the cars get close enough to block each other.
function reserveMerges(){
 const winners=new Map()
 for(const o of cars){
  for(const ev of o.events){
   if(ev.s-o.s>23)break
   if(!ev.e.crossing)continue
   const current=winners.get(ev.e.to)
   const red=ev.e.signal&&phase(ev.e)!==2&&!ev.committed&&ev.s-o.s>2
   const score=ev.s-o.s+(ev.e.name.startsWith('כיכר')?-3:0)+(red?30:0)
   if(!current||score<current.score)winners.set(ev.e.to,{o,score,ev})
  }
 }
 return winners
}
function curveLimit(o){
 let limit=10.4
 // Work back from the apex using comfortable braking acceleration. Bound
 // lateral acceleration and yaw rate even on very short connectors.
 for(const p of o.path){
  const ahead=p.s-o.s
  if(ahead>30)break
  const k=abs(p.curve)
  if(k<.02)continue
  const corner=Math.min(Math.sqrt(2.45/k),.82/k)
  limit=min(limit,Math.sqrt(corner*corner+5*max(0,ahead-1.4)))
 }
 return limit
}
function targetSpeed(o,winners){
 let limit=curveLimit(o)
 for(const event of o.events){
  const dist=event.s-o.s
  if(dist>34)break
  if(dist>0&&dist<=23&&event.e.crossing){
   const winner=winners.get(event.e.to)
   const crossing=abs(sin(winner.ev.e.angle-event.e.angle))>.49
   if(winner.o!==o&&(winner.ev.exit===event.exit||crossing)){
    limit=min(limit,Math.sqrt(6*max(0,dist-6)))
   }
  }
  if(!event.e.signal||dist<2||event.committed)continue
  const light=phase(event.e)
  const stop=dist-5.55
  if(light===1&&stop<o.v*o.v/8&&o.v>1){event.committed=true;continue}
  if(light!==2)limit=min(limit,Math.sqrt(6*max(0,stop)))
 }
 limit=followingLimit(o,x,z,null,limit)
 for(let q of cars)if(q!==o)limit=followingLimit(o,q.x,q.z,q,limit)
 return limit
}
function driveAI(dt){
 // All drivers read the same snapshot before any car moves.
 const winners=reserveMerges()
 for(const o of cars)o.limit=targetSpeed(o,winners)
 for(const o of cars){
  const old=o.v
  o.v=clamp(o.limit<.08?0:o.limit,old-dt*5.8,old+dt*2.2)
  o.brake=o.limit<old-.06||o.v<.4
  o.s+=(old+o.v)*dt*.5
  place(o)
 }
}
