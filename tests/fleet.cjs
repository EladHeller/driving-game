const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm')
vm.runInNewContext(fs.readFileSync('dist/fleet.js','utf8')+`
for(const [i,[name,w,h,l,lamp,plateY]] of specs.entries()){
 const model=unpack(Uint8Array.from(fs.readFileSync('dist/cars/'+name+'.mesh')).buffer,new Uint8Array(4194304).fill(123),w,h,l,-1)
 Object.assign(model,{id:i,lamp,plateY})
 assert(model.indices.length>=17000)
 assert(model.indices.every(x=>x<model.points.length/8))
 let buf=new Uint8ClampedArray(272*160*4),depth=new Float32Array(272*160)
 for(let j=0;j<36;++j){
  const a=j*Math.PI/18
  raster(model,buf,depth,272,160,136,56,430,0,10,1.4,Math.cos(a),Math.sin(a),false)
  assert(depth.reduce((n,z)=>n+(z>0),0)>2800)
 }
 let reds=[]
 for(let brake of [false,true]){
  raster(model,buf,depth,272,160,136,56,430,0,10,1.4,1,0,brake)
  reds.push(buf.reduce((n,k,j)=>n+(j%4===0?k:0),0))
 }
 assert(reds[1]>reds[0]);console.log(name,model.indices.length/3,'triangles, 36 views and brake lights passed')
}
`,{fs,assert,console})
