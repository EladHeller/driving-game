const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {network,district}=vm.runInNewContext(['district','roads'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;\n')+';({network,district})')
const {edges,missions,route,match,at}=network
for(const e of edges){
 assert(e.len>0&&e.next.length>0&&e.r>0)
 for(const j of e.next)assert.equal(edges[j].from,e.to)
 for(let s of [0,.25,.5,.75,1]){
  const p=match(...at(e,s*e.len),e.angle)
  assert(p.clear>=e.r-.001)
 }
}
for(const m of missions){
 for(const e of edges){
  let r=route({e,s:e.len/2},m)
  assert(Number.isFinite(r.dist))
  assert.equal(r.legs.at(-1).e.id,m.target)
  assert.deepEqual(r.path.at(-1),m.goal)
  assert(r.legs.length<=edges.length)
  for(let j=1;j<r.legs.length;j++)assert(r.legs[j-1].e.next.includes(r.legs[j].e.id))
 }
 let r=route({e:edges[district.start],s:12},m)
 assert.equal(r.legs[0].e.name,'היצירה')
 assert(r.turn.exit>=1)
 assert(r.dist>260&&r.dist<1600)
 let dest=edges[m.target]
 assert.equal(route(match(...m.goal,dest.angle),m).dist.toFixed(1),'0.0')
 console.log(edges.length,'approaches tested to',dest.name,Math.round(r.dist),'m from start')
}
