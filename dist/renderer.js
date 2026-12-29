'use strict'
// WebGL2 street renderer. The transparent canvas above it owns the dashboard,
// navigation, showroom and controls. All shaders and scenery are bundled with the game.
function createStreetView(canvas3d){
 const gl=canvas3d.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
 if(!gl)return null
 const G=gl,texture2=G.TEXTURE_2D,depthSize=min(2048,G.getParameter(G.MAX_TEXTURE_SIZE))
 function program(fragment){
  const handle=gl.createProgram()
  function compile(type,src){
   const obj=gl.createShader(type)
   gl.shaderSource(obj,src);gl.compileShader(obj)
   if(!gl.getShaderParameter(obj,G.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj))
   gl.attachShader(handle,obj);gl.deleteShader(obj)
  }
  compile(G.VERTEX_SHADER,cityVertex);compile(G.FRAGMENT_SHADER,fragment)
  gl.linkProgram(handle)
  if(!gl.getProgramParameter(handle,G.LINK_STATUS))throw Error(gl.getProgramInfoLog(handle))
  const uniform={}
  for(let i=0;i<gl.getProgramParameter(handle,G.ACTIVE_UNIFORMS);i++){
   const {name}=gl.getActiveUniform(handle,i)
   uniform[name]=gl.getUniformLocation(handle,name)
  }
  gl.useProgram(handle)
  ;['tiles','plan','grain','sunMap','paintwork','registration'].forEach((name,i)=>{
   if(uniform[name])gl.uniform1i(uniform[name],i)
  })
  return {handle,...uniform}
 }
 const scene=program(cityFragment),shadow=program(shadowFragment)
 function bind(unit,handle,type=texture2){
  gl.activeTexture(G.TEXTURE0+unit)
  gl.bindTexture(type,handle)
 }
 function texture(unit,source,w,h){
  const handle=gl.createTexture()
  bind(unit,handle)
  if(w)gl.texImage2D(texture2,0,G.RGBA,w,h,0,G.RGBA,G.UNSIGNED_BYTE,source)
  else gl.texImage2D(texture2,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,source)
  gl.generateMipmap(texture2)
  gl.texParameteri(texture2,G.TEXTURE_MIN_FILTER,G.LINEAR_MIPMAP_LINEAR)
  return handle
 }
 const art=streetArt(),groups=streetGeometry(art)
 const array=G.TEXTURE_2D_ARRAY
 bind(0,gl.createTexture(),array)
 gl.texStorage3D(array,9,G.RGBA8,256,256,art.tiles.length)
 const scratch=asset(256,256,()=>{}),ctx=scratch.getContext('2d')
 art.tiles.forEach((img,i)=>{
  ctx.clearRect(0,0,256,256);ctx.drawImage(img,0,0,256,256)
  gl.texSubImage3D(array,0,0,0,i,256,256,1,G.RGBA,G.UNSIGNED_BYTE,scratch)
 })
 gl.generateMipmap(array)
 gl.texParameteri(array,G.TEXTURE_MIN_FILTER,G.LINEAR_MIPMAP_LINEAR)
 const filter=gl.getExtension('EXT_texture_filter_anisotropic')
 if(filter)gl.texParameterf(array,filter.TEXTURE_MAX_ANISOTROPY_EXT,min(4,gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
 texture(1,groundPlan());texture(2,art.noise)
 const sunMap=gl.createTexture(),fbo=gl.createFramebuffer()
 bind(3,sunMap)
 gl.texStorage2D(texture2,1,G.DEPTH_COMPONENT24,depthSize,depthSize)
 gl.texParameteri(texture2,G.TEXTURE_COMPARE_MODE,G.COMPARE_REF_TO_TEXTURE)
 for(let setting of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])gl.texParameteri(texture2,setting,G.LINEAR)
 gl.bindFramebuffer(G.FRAMEBUFFER,fbo)
 gl.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,texture2,sunMap,0)
 gl.drawBuffers([G.NONE]);gl.readBuffer(G.NONE)
 if(gl.checkFramebufferStatus(G.FRAMEBUFFER)!==G.FRAMEBUFFER_COMPLETE)throw Error('Shadow framebuffer incomplete')
 gl.bindFramebuffer(G.FRAMEBUFFER,null)
 function buffer(data,car=false,dynamic=false){
  const vao=gl.createVertexArray(),handle=gl.createBuffer()
  gl.bindVertexArray(vao);gl.bindBuffer(G.ARRAY_BUFFER,handle)
  gl.bufferData(G.ARRAY_BUFFER,data,dynamic?G.DYNAMIC_DRAW:G.STATIC_DRAW)
  let off=0
  ;(car?[3,2,3]:[3,2,3,3,2]).forEach((size,i)=>{
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,size,G.FLOAT,false,(car?8:13)*4,off*4);off+=size
  })
  return {vao,handle}
 }
 groups.sort((a,b)=>b.range-a.range)
 const city=gl.createVertexArray()
 gl.bindVertexArray(city)
 const vertices=gl.createBuffer()
 gl.bindBuffer(G.ARRAY_BUFFER,vertices)
 gl.bufferData(G.ARRAY_BUFFER,groups.reduce((n,g)=>n+g.used,0),G.STATIC_DRAW)
 let total=0
 for(const g of groups){
  gl.bufferSubData(G.ARRAY_BUFFER,total,g.bytes.subarray(0,g.used))
  g.start=total/96*6*4;g.count=g.used/96*6
  total+=g.used
  delete g.bytes;delete g.pos;delete g.short
 }
 const indices=new Uint32Array(total/96*6)
 for(let i=0,j=0;i<indices.length;i+=6,j+=4){
  indices[i]=indices[i+3]=j;indices[i+1]=j+1;indices[i+2]=indices[i+4]=j+2;indices[i+5]=j+3
 }
 const elements=gl.createBuffer()
 gl.bindBuffer(G.ELEMENT_ARRAY_BUFFER,elements)
 gl.bufferData(G.ELEMENT_ARRAY_BUFFER,indices,G.STATIC_DRAW)
 function attribute(i,n,type,offset,normalized=false){
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i,n,type,normalized,24,offset)
 }
 function mapAttributes(){
  attribute(0,3,G.FLOAT,0);attribute(1,2,G.SHORT,12);attribute(2,3,G.BYTE,16,true)
  attribute(3,3,G.UNSIGNED_BYTE,19,true);attribute(4,2,G.UNSIGNED_BYTE,22)
 }
 mapAttributes()
 // A separate VAO keeps the per-instance divisor out of ordinary city draws.
 const grove=gl.createVertexArray(),poses=gl.createBuffer()
 gl.bindVertexArray(grove)
 gl.bindBuffer(G.ARRAY_BUFFER,vertices);gl.bindBuffer(G.ELEMENT_ARRAY_BUFFER,elements)
 mapAttributes()
 const instances=new Float32Array(4*max(...Array.from(art.treeModels.values(),m=>m.placements.length)))
 gl.bindBuffer(G.ARRAY_BUFFER,poses)
 gl.bufferData(G.ARRAY_BUFFER,instances.byteLength,G.DYNAMIC_DRAW)
 gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,G.FLOAT,false,16,0)
 gl.vertexAttribDivisor(5,1)
 const dynamic=buffer(4096*13*4,false,true),models=[]
 function carModel(m){
  if(!models[m.id]){
   const mesh=buffer(m.points,true)
   gl.bindBuffer(G.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(G.ELEMENT_ARRAY_BUFFER,m.indices,G.STATIC_DRAW)
   mesh.texture=texture(4,m.texture,1024,1024)
   mesh.plate=texture(5,m.plate,256,68)
   models[m.id]=mesh
  }
  return models[m.id]
 }
 // Only visibility depends on distance. The model, orientation and scale
 // stay identical in the windscreen, mirror and shadow pass.
 function drawTrees(program,cs,sn,focal,range){
  const depth=program===shadow
  gl.bindVertexArray(grove)
  gl.bindBuffer(G.ARRAY_BUFFER,poses)
  for(const mesh of art.treeModels.values()){
   let used=0
   for(const pose of mesh.placements){
    const dx=pose[0]-(depth?sx:X),dz=pose[1]-(depth?sz:Z)
    if(dx*dx+dz*dz>range*range)continue
    if(depth){
     if(abs(dx)>114||abs(dz)>114)continue
    }else{
     const d=sn*dx-cs*dz
     if(d< -6||abs(dx*cs+dz*sn)*focal>d+6*(1+focal))continue
    }
    instances.set(pose,used);used+=4
   }
   if(!used)continue
   gl.bufferSubData(G.ARRAY_BUFFER,0,instances,0,used)
   gl.drawElementsInstanced(G.TRIANGLES,mesh.count,G.UNSIGNED_INT,mesh.start,used/4)
  }
 }
 let sx=Infinity,sz=Infinity
 function shadows(){
  if(abs(X-sx)<21&&abs(Z-sz)<21)return
  sx=round(X);sz=round(Z)
  gl.useProgram(shadow.handle)
  gl.uniform1i(shadow.shadowPass,1)
  gl.uniform1i(shadow.packedUV,1)
  gl.uniform2f(shadow.shadowCenter,sx,sz)
  gl.bindFramebuffer(G.FRAMEBUFFER,fbo)
  gl.viewport(0,0,depthSize,depthSize)
  gl.clear(G.DEPTH_BUFFER_BIT)
  gl.bindVertexArray(city)
  for(const g of groups){
   if(g.tree)continue
   if(g.range<400&&(abs(sx-g.x)>183||abs(sz-g.z)>183))continue
   gl.drawElements(G.TRIANGLES,g.count,G.UNSIGNED_INT,g.start)
  }
  drawTrees(shadow,0,0,0,156)
  gl.bindFramebuffer(G.FRAMEBUFFER,null)
 }
 const overlay=new Float32Array(4096*13)
 let count
 function quad(A,B,C,D,kind,col=[1,1,1]){
  function put(p,u,v){
   overlay.set([p[0],p[1],p[2],u,v,0,1,0,...col,kind,0],count)
   count+=13
  }
  put(A,0,0);put(B,1,0);put(C,1,1);put(A,0,0);put(C,1,1);put(D,0,1)
 }
 function flush(){
  if(!count)return
  gl.bindVertexArray(dynamic.vao)
  gl.bindBuffer(G.ARRAY_BUFFER,dynamic.handle)
  gl.bufferSubData(G.ARRAY_BUFFER,0,overlay,0,count)
  gl.drawArrays(G.TRIANGLES,0,count/13)
  count=0
 }
 function landscape(){
  count=0
  const p=(u,y,b)=>[X+u*399,y*399,Z+b*399]
  quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),10)
  for(let k of [-1,1]){
   quad(p(k,1,1),p(k,1,-1),p(k,-1,-1),p(k,-1,1),10)
   quad(p(-1,1,k),p(1,1,k),p(1,-1,k),p(-1,-1,k),10)
  }
  quad([-700,0,-700],[-700,0,700],[700,0,700],[700,0,-700],1)
  flush()
 }
 function routeMarks(){
  if(mode<0)return
  let e=edges[district.goals[mode]],t=e.len*.6,w=min(2.75,e.r-.24)
  function point(s,r){
   const [u,b]=at(e,s,r);return [u,.055,b]
  }
  quad(point(t-6,-w),point(t+6,-w),point(t+6,w),point(t-6,w),7,[.03,.83,.57])
  if(nav.dist<8)return
  let n=0,next=7
  for(let i=1;i<nav.path.length&&n<46;i++){
   const [x,z]=nav.path[i-1],[u,b]=nav.path[i],len=hypot(u-x,b-z)
   if(len<.001)continue
   e={x,z,dx:(u-x)/len,dz:(b-z)/len}
   for(;next<n+len&&next<=46;next+=6){
    let t=next-n
    for(let r of [-.57,.57])quad(point(t,r),point(t+.75,0),point(t+.36,0),point(t-.39,r),7,[.32,1,.81])
   }
   n+=len
  }
 }
 const parked=bays.filter(o=>!o.empty)
 function render(focalX,focalY,offset,mirror){
  let sn=mirror?-sin(a):S,cs=mirror?-cos(a):C
  gl.uniform2f(scene.heading,cs,sn)
  gl.uniform4f(scene.lens,focalX,focalY,offset,mirror?-1:1)
  gl.uniform1i(scene.vehicle,0)
  gl.uniform1i(scene.packedUV,1)
  gl.bindVertexArray(city)
  const span=Math.sqrt(1+focalX*focalX)*55
  for(const g of groups){
   if(g.tree)continue
   const dx=g.x-X,dz=g.z-Z,d=sn*dx-cs*dz
   if(d< -55||d>(mirror?115:g.range)+44||abs(dx*cs+dz*sn)*focalX>d+span)continue
   gl.drawElements(G.TRIANGLES,g.count,G.UNSIGNED_INT,g.start)
  }
  drawTrees(scene,cs,sn,focalX,mirror?110:170)
  gl.uniform1i(scene.packedUV,0)
  landscape()
  const visible=[]
  for(const list of [cars,patrols,parked])for(const o of list){
   const dx=o.x-X,dz=o.z-Z,d=sn*dx-cs*dz
   if(d< -3||d>(o.parked?(mirror?48:83):mirror?80:151)||abs(dx*cs+dz*sn)*focalX>d+6)continue
   let m=meshes[o.type]||meshes.find(Boolean)
   if(!m)continue
   visible.push([o,m])
   function point(x,z){
    const u=x*m.width*.7,b=z*m.length*.64
    return [o.x+u*cos(o.a)-b*sin(o.a),.037,o.z+u*sin(o.a)+b*cos(o.a)]
   }
   quad(point(-1,-1),point(1,-1),point(1,1),point(-1,1),8)
  }
  gl.enable(G.BLEND);gl.depthMask(false)
  if(!mirror)routeMarks()
  flush()
  gl.disable(G.BLEND);gl.depthMask(true)
  for(const [o,m] of visible)if(o.police){
   const p=(u,h,b)=>[o.x+u*cos(o.a)-b*sin(o.a),m.height+h,o.z+u*sin(o.a)+b*cos(o.a)]
   for(const side of [-1,1]){
    const lo=side*.34-.315,hi=lo+.63
    const color=side<0?[.03,.32,1]:[1,.025,.07]
    for(const b of [-.15,.15])quad(p(lo,.18,b),p(hi,.18,b),p(hi,.01,b),p(lo,.01,b),14,color)
    for(const u of [lo,hi])quad(p(u,.18,-.15),p(u,.18,.15),p(u,.01,.15),p(u,.01,-.15),14,color)
    quad(p(lo,.18,-.15),p(hi,.18,-.15),p(hi,.18,.15),p(lo,.18,.15),14,color)
   }
  }
  flush()
  gl.uniform1i(scene.vehicle,1)
  for(let [o,m] of visible){
   const asset=carModel(m)
   gl.bindVertexArray(asset.vao)
   bind(4,asset.texture);bind(5,asset.plate)
   gl.uniform4f(scene.car,o.x,o.z,cos(o.a),sin(o.a))
   gl.uniform4f(scene.dimensions,m.width,m.height,m.length,m.plateY)
   gl.uniform1f(scene.lampHeight,m.lamp)
   gl.uniform1i(scene.police,o.police?1:0)
   gl.uniform1f(scene.braking,o.brake?1:0)
   gl.uniform1f(scene.turnSignal,indicator(o))
   gl.drawElements(G.TRIANGLES,m.indices.length,G.UNSIGNED_SHORT,0)
  }
 }
 gl.enable(G.DEPTH_TEST)
 gl.blendFunc(G.SRC_ALPHA,G.ONE_MINUS_SRC_ALPHA)
 return function draw3d(mirror,scale){
  let w=round(W*scale),h=round(H*scale)
  if(canvas3d.width!==w||canvas3d.height!==h){canvas3d.width=w;canvas3d.height=h}
  shadows()
  gl.useProgram(scene.handle)
  gl.uniform3f(scene.camera,X,eye,Z)
  gl.uniform2f(scene.shadowCenter,sx,sz)
  gl.uniform1f(scene.clockTime,time)
  gl.viewport(0,0,w,h)
  gl.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)
  // Skip fragments completely covered by the instrument panel.
  gl.enable(G.SCISSOR_TEST)
  const trim=floor(min(W/1220,H/875)*241*scale)
  gl.scissor(0,trim,w,h-trim)
  render(2*F/W,2*F/H,1-2*Y/H,false)
  gl.disable(G.SCISSOR_TEST)
  if(mirror){
   const {x,y,width,height}=mirror
   const bounds=[round(x*scale),round((H-y-height)*scale),round(width*scale),round(height*scale)]
   gl.enable(G.SCISSOR_TEST);gl.scissor(...bounds);gl.viewport(...bounds)
   gl.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)
   render(1.35,1.35*width/height,.14,true)
   gl.disable(G.SCISSOR_TEST)
  }
 }
}
