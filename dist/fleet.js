// Indexed vehicle meshes. Shared perspective and depth buffer for the software renderer.
function unpack(buffer,texture,width,height,length,sign=1){
 const view=new DataView(buffer),n=view.getUint32(0,true),points=new Float32Array(8*n)
 for(let i=0;i<n;i++){
  const off=i*14+4,j=i*8
  points[j]=view.getInt16(off,true)*width*sign/60000
  points[j+1]=(view.getInt16(off+2,true)/60000+.5)*height
  points[j+2]=view.getInt16(off+4,true)*length*sign/60000
  points[j+3]=view.getUint16(off+6,true)/64
  points[j+4]=view.getUint16(off+8,true)/64
  points[j+5]=view.getInt8(off+10)*sign/127
  points[j+6]=view.getInt8(off+11)/127
  points[j+7]=view.getInt8(off+12)*sign/127
 }
 return {points,indices:new Uint16Array(buffer,4+14*n),texture,width,height,length,screen:new Float32Array(n*6)}
}
function raster(model,rgba,depth,w,h,cx,cy,f,side,dist,eye,L,M,brake,turn=0){
 const {points:p,indices,texture,screen:q}=model
 depth.fill(0,0,w*h);rgba.fill(0,0,w*h*4)
 for(let i=0,j=0;i<p.length;i+=8,j+=6){
  let dx=side+p[i]*L-p[i+2]*M,d=dist-p[i]*M-p[i+2]*L,inv=1/d
  q[j]=cx+f*dx*inv;q[j+1]=cy+f*(eye-p[i+1])*inv;q[j+2]=inv
  q[j+3]=p[i+3]*inv;q[j+4]=p[i+4]*inv
  const nx=p[i+5]*L-p[i+7]*M,ny=p[i+6],nz=p[i+5]*M+p[i+7]*L
  let diffuse=Math.max(0,ny*.78+nx*.46+nz*.37)
  q[j+5]=(.73+diffuse*.44+.17*ny+.16*Math.max(0,nz))*inv
 }
 for(let i=0;i<indices.length;i+=3){
  let a=indices[i]*6,b=indices[i+1]*6,c=indices[i+2]*6
  let ax=q[a],ay=q[a+1],bx=q[b],by=q[b+1],xx=q[c],yy=q[c+1]
  let u=bx-ax,v=by-ay,s=xx-ax,t=yy-ay,area=u*t-v*s
  if(area>=-.001||q[a+2]<=0||q[b+2]<=0||q[c+2]<=0)continue
  let x0=Math.max(0,Math.ceil(Math.min(ax,bx,xx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,xx)))
  let y0=Math.max(0,Math.ceil(Math.min(ay,by,yy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,yy)))
  if(x1<x0||y1<y0)continue
  let inv=1/area,step1=t*inv,step2=-v*inv
  for(let y=y0;y<=y1;y++){
   let r=((x0-ax)*t-(y-ay)*s)*inv,k=((y-ay)*u-(x0-ax)*v)*inv
   for(let x=x0;x<=x1;x++,r+=step1,k+=step2){
    let l=1-r-k
    if(l<-.00001||r<-.00001||k<-.00001)continue
    let pixel=y*w+x,z=l*q[a+2]+r*q[b+2]+k*q[c+2]
    if(z<=depth[pixel])continue
    depth[pixel]=z
    let tx=(l*q[a+3]+r*q[b+3]+k*q[c+3])/z|0,ty=(l*q[a+4]+r*q[b+4]+k*q[c+4])/z|0
    let src=(ty*1024+tx)*4,dst=pixel*4
    let light=(l*q[a+5]+r*q[b+5]+k*q[c+5])/z
    let red=texture[src],green=texture[src+1],blue=texture[src+2]
    const localZ= (z>0?(dist-1/z)*L-((x-cx)/f/z-side)*M:0)
    if(localZ>model.length*.21&&localZ<model.length*.42&&model.id===0){
     let ny=(eye-(y-cy)/f/z)/model.height
     let lx=Math.abs(((x-cx)/f/z-side)*L+(dist-1/z)*M)
     if(ny>.706&&ny<.978&&lx<.75-.54*(ny-.706))light*=.51+(ny-.706)*1.18
    }
    if(Math.abs(localZ)>model.length*.395){
     let lx=((x-cx)/f/z-side)*L+(dist-1/z)*M
     let ly=eye-(y-cy)/f/z,ny=ly/model.height,ax=Math.abs(lx)/model.width
     let dy=ny-model.lamp,led=false,tail=false
     if(localZ>0&&ax<.437){
      switch(model.id){
       case 0: tail=ax>.206&&Math.abs(dy-(ax-.3)*.12)<.018+.12*(ax-.2);led=dy>(ax-.3)*.12-.006;break
       case 1: tail=ax>.25&&Math.abs(dy-.2*(ax-.3))<.025+.26*(ax-.25);led=dy>.014||ax>.38;break
       case 2: tail=ax>.235&&Math.abs(dy)<.038||ax>.37&&dy>-.105&&dy<.035;led=Math.abs(dy)<.011||ax>.401;break
       case 3: tail=((ax-.332)**2/.012+dy**2/.003)<1;led=Math.abs(dy)>.017||ax>.383;break
       case 4: tail=Math.abs(dy)<.012+Math.max(0,ax-.23)*.11;led=Math.abs(dy)<.008;break
       case 5: tail=ax>.208&&Math.abs(dy-.16*(ax-.31))<.029+.075*(ax-.24);led=dy>0||ax>.394;break
      }
     }
     if(tail){
      red=brake?255:led?255:131;green=brake?(led?153:32):led?56:12;blue=brake?26:20;light=1
     }
     if(lx*turn>model.width*.33&&ax<.44&&Math.abs(dy)<.04){
      red=255;green=159;blue=6;light=1
     }
     if(localZ>0&&ny>.27&&ny<.286&&ax<.4){light*=.64}
     let ph=localZ>0?model.plateY:.47
     if(Math.abs(lx)<.273&&Math.abs(ly-ph)<.073&&model.plate){
      let px=Math.floor(256*(.5+lx/.546*(localZ>0?1:-1))),py=Math.floor(68*(.5-(ly-ph)/.146))
      let pi=(px+py*256)*4
      red=model.plate[pi];green=model.plate[pi+1];blue=model.plate[pi+2];light=1
     }
    }
    
    rgba[dst]=red*light;rgba[dst+1]=green*light;rgba[dst+2]=blue*light;rgba[dst+3]=255
   }
  }
 }
}

const specs=[
 ['four-door-fastback-sedan',2.02,1.44,4.78,.596,.59,'ספורטבק כסופה'],
 ['blue-hatchback-car',1.92,1.48,4.04,.55,.54,'האצ׳בק אדומה'],
 ['blue-suv',2.06,1.82,4.61,.55,.61,'רכב פנאי כחול'],
 ['black-sedan-car',2.01,1.47,4.68,.596,.66,'סדאן שחורה'],
 ['white-electric-suv',2.04,1.69,4.62,.598,.58,'קרוסאובר חשמלי'],
 ['gray-crossover-suv',2.02,1.68,4.49,.56,.72,'קרוסאובר אפור']
]
const meshes=[],pool=[],farViews=new Map()
async function loadMesh(i){
 const [name,w,h,l,lamp,plateY]=specs[i],base='cars/'+name
 const img=new Image();img.src=base+'.webp'
 const [buffer]=await Promise.all([fetch(base+'.mesh').then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()}),img.decode()])
 const el=document.createElement('canvas');el.width=el.height=1024
 const g=el.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0)
 const m=unpack(buffer,g.getImageData(0,0,1024,1024).data,w,h,l,-1)
 m.id=i;m.lamp=lamp;m.plateY=plateY
 g.fillStyle='#15171b';g.fillRect(0,0,256,68);g.fillStyle='#ffbf15';g.fillRect(5,5,246,58)
 g.fillStyle='#20488a';g.fillRect(5,5,21,58)
 g.fillStyle='#1c1914';g.font='bold 43px Arial';g.textAlign='center';g.fillText((32+i*11)+'-8'+(30+i*7)+'-'+(26+i*3),138,50,214)
 m.plate=g.getImageData(0,0,256,68).data
 meshes[i]=m
}
function projectCar(ctx,m,side,d,angle,f,cx,cy,eye,brake,maxSize,viewport,parked=false,turn=0){
 if(!m||d<.15)return
 if((d>44&&f/d<27)||(parked&&d>12)){
  // Distant vehicles reuse small views of the same mesh, sampled every five degrees.
  const delta=Math.atan2(side,d),n=Math.round((angle-delta)*36/Math.PI),key=m.id+':'+n+':'+Number(brake)+':'+turn
  if(!farViews.has(key)){
   if(farViews.size>260)farViews.delete(farViews.keys().next().value)
   let el=document.createElement('canvas');el.width=176;el.height=76
   let g=el.getContext('2d'),img=g.createImageData(176,76),r=n*Math.PI/36
   raster(m,img.data,new Float32Array(176*76),176,76,88,15,1920,0,60,1.38,Math.cos(r),Math.sin(r),brake,turn)
   g.putImageData(img,0,0);farViews.set(key,el)
  }
  const k=f/d/32,kw=k/Math.cos(delta)
  ctx.drawImage(farViews.get(key),cx+side*f/d-88*kw,cy-15*k,176*kw,76*k)
  return
 }
 let L=Math.cos(angle),M=Math.sin(angle)
 const ex=.5*m.width,ez=.5*m.length
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 for(let x of [-ex,ex])for(let z of [-ez,ez]){
  const k=f/Math.max(.08,d-M*x-L*z),u=cx+k*(side+L*x-M*z)
  left=Math.min(left,u);right=Math.max(right,u)
  top=Math.min(top,cy+(eye-m.height)*k);bottom=Math.max(bottom,cy+eye*k)
 }
 left=Math.max(-2,Math.floor(left)-2);right=Math.min(viewport+2,Math.ceil(right)+2)
 if(left>=right||bottom-top<1)return
 top=Math.max(-viewport,Math.floor(top)-2);bottom=Math.min(viewport*2,Math.ceil(bottom)+2)
 if(top>=bottom)return
 const W=right-left,H=bottom-top
 let scale=Math.min(maxSize/Math.max(W,H),W<210?1.65:1.1)
 let w=Math.ceil(W*scale),h=Math.ceil(H*scale)
 let size=64;while(size<Math.max(w,h))size*=2
 if(!pool[size]){
  const el=document.createElement('canvas');el.width=el.height=size
  let g=el.getContext('2d')
  pool[size]={el,g,data:g.createImageData(size,size),depth:new Float32Array(size*size)}
 }
 const {el,g,data,depth}=pool[size]
 raster(m,data.data,depth,size,h,(cx-left)*scale,(cy-top)*scale,f*scale,side,d,eye,L,M,brake,turn)
 g.clearRect(0,h,w+1,1);g.putImageData(data,0,0,0,0,w+1,h)
 ctx.drawImage(el,0,0,w,h,left,top,w/scale,h/scale)
}
