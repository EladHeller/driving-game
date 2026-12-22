// Road coordinates in metres, x east, z south. Directed edges carry allowed turns.
const network=(()=>{
 const {points,roads,marks}=district
 const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t))
 const edges=roads.map(([from,to,name,r,lanes,one,next],id)=>{
  const [x,z]=points[from],[u,b]=points[to],len=Math.hypot(u-x,b-z),dx=(u-x)/len,dz=(b-z)/len
  return {id,from,to,name,r,lanes,one,next,prev:[],x,z,u,b,len,dx,dz,angle:Math.atan2(dx,-dz),offset:one?0:Math.min(2.1,r/2),signal:marks[to]===1}
 })
 for(let e of edges)for(let i of e.next)edges[i].prev.push(e.id)
 // A single intersection can contain several marked OSM nodes. A short
 // connector reached only through signalized entries is inside the junction.
 // Keep stop lines at the entrances, never in the middle of a turn.
 const internal=edges.filter(e=>e.signal&&e.len<=15&&e.prev.length&&e.prev.every(i=>edges[i].signal))
 const cluster=points.map((_,i)=>i)
 function root(i){while(cluster[i]!==i)i=cluster[i];return i}
 for(const e of internal){
  cluster[root(e.from)]=root(e.to)
  e.signal=false
 }
 const axes=new Map()
 for(const e of edges.filter(e=>e.signal).sort((a,b)=>b.lanes-a.lanes)){
  e.junction=root(e.to)
  const axis=axes.get(e.junction)||e
  axes.set(e.junction,axis)
  // Diagonally aligned crossing roads also need opposite light phases.
  const same=Math.abs(e.dx*axis.dx+e.dz*axis.dz)>.64
  const horizontal=Math.abs(axis.dx)>Math.abs(axis.dz)
  e.lightOffset=same===horizontal?10:0
 }
 const bins=new Map()
 for(let e of edges){
  for(let i=Math.floor((Math.min(e.x,e.u)-14)/25);i<=Math.floor((Math.max(e.x,e.u)+14)/25);i++)
   for(let j=Math.floor((Math.min(e.z,e.b)-14)/25);j<=Math.floor((Math.max(e.z,e.b)+14)/25);j++){
    let k=i*1000+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(e)
   }
 }
 function match(x,z,a,old,preferred){
  let best=Infinity,edge,s=0,clear=-Infinity
  for(let e of bins.get(Math.floor(x/25)*1000+Math.floor(z/25))||edges){
   let t=Math.max(0,Math.min(e.len,(x-e.x)*e.dx+(z-e.z)*e.dz))
   let d=Math.hypot(x-e.x-e.dx*t,z-e.z-e.dz*t)
   clear=Math.max(clear,e.r-d)
   let cost=d+1.5*(1-Math.cos(e.angle-a))-(old===e?.24:old?.next.includes(e.id)?.12:0)
   // Another incoming arm can pass closer to the car than its own centreline near a junction.
   if(old&&old!==e&&(old.to===e.to||old.from===e.to)&&t>e.len-5)cost+=1.8
   if(preferred===e&&d<1.65)cost-=.53
   if(cost<best){best=cost;edge=e;s=t}
  }
  return {e:edge,s,clear}
 }
 function at(e,s,offset=0){return [e.x+s*e.dx-offset*e.dz,e.z+s*e.dz+offset*e.dx]}
 // A reverse shortest path tree per mission makes rerouting a table lookup.
 function solve(target){
  const costs=edges.map(()=>Infinity),next=[],open=[target]
  costs[target]=0
  while(open.length){
   open.sort((a,b)=>costs[b]-costs[a])
   const i=open.pop(),e=edges[i]
   for(let j of e.prev){
    let n=costs[i]+e.len
    if(n<costs[j]){costs[j]=n;next[j]=e;open.push(j)}
   }
  }
  return {target,goal:at(edges[target],edges[target].len*.6),next,costs}
 }
 const missions=district.goals.map(solve)
 function route(loc,m){
  const {e,s}=loc
  let path=[at(e,s)],legs=[],dist=-s,edge=e
  if(edge.id===m.target&&s>e.len*.6+6){
   dist+=e.len;path.push(points[e.to]);edge=edges[e.next[0]]
  }
  while(edge&&legs.length<=edges.length){
   legs.push({e:edge,start:Math.max(0,dist)})
   if(edge.id===m.target){dist+=edge.len*.6;path.push(m.goal);break}
   dist+=edge.len;path.push(points[edge.to]);edge=m.next[edge.id]
  }
  let turn
  for(let i=1;i<legs.length;i++){
   let prev=legs[i-1].e,{e:now,start}=legs[i],angle=wrap(now.angle-prev.angle)
   if(prev.name.startsWith('כיכר')&&now.name===prev.name)continue
   if(now.name.startsWith('כיכר')){
    let end=i,exit=1
    while(end+1<legs.length&&legs[end+1].e.name===now.name){
     if(legs[end].e.next.length>1)exit++
     end++
    }
    turn={start,exit,name:legs[end+1]?.e.name||now.name,angle};break
   }
   if((Math.abs(angle)>.45&&prev.next.length>1)||prev.name.startsWith('כיכר')){
    turn={start,angle,name:now.name||legs.slice(i,i+7).find(k=>k.e.name)?.e.name||'כביש מקשר'};break
   }
  }
  return {path,dist:Math.max(0,dist),turn,legs}
 }
 return {edges,at,match,wrap,missions,route}
})()
