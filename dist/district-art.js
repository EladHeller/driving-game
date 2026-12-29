'use strict'
// Original artwork, shared by all street segments. A separate seed keeps visual changes
// independent of traffic planning and makes the streets stable when revisiting them.
function streetArt(){
 let state=31097
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const tiles=[],names=new Map()
 function tile(img){tiles.push(img);return tiles.length-1}
 function label(name,ground='#13528a',ink='#fff',sub=''){
  const key=name+ground+sub
  if(!names.has(key))names.set(key,tile(asset(384,96,g=>{
   g.fillStyle=ground;g.fillRect(0,0,384,96)
   g.strokeStyle=ink;g.lineWidth=3;g.strokeRect(6,6,372,84)
   g.fillStyle=ink;g.textAlign='center';g.font='bold '+(sub?48:58)+'px Arial'
   g.fillText(name,192,sub?51:68,341)
   if(sub){g.font='21px Arial';g.fillText(sub,192,78,335)}
  })))
  return names.get(key)
 }
 const shops=[
  ['קפה השדרה','#16483d','COFFEE & BAKERY'],['אופטיקה','#172536','OPTICS'],['פרחים','#9a5038','FLOWERS'],
  ['לחם וחמאה','#8e3528','BAKERY'],['תכשיטי הבורסה','#1f2934','DIAMONDS'],['גלידה','#277777','GELATO'],
  ['סטודיו','#433947','DESIGN STUDIO'],['ספרים','#1d455b','BOOKS'],['פינת הרחוב','#a45422','BISTRO']
 ].map(([n,s,t])=>label(n,s,'#fff2d3',t))
 const finishes={}
 for(let style of ['sand','cream','stone','ribbon','azure','mirror','silver','grid','sapphire','shop','lobby']){
  const store=style==='shop'||style==='lobby',glass=['azure','mirror','silver','grid','sapphire'].includes(style)
  finishes[style]=[0,1].map(i=>tile(facadeTexture(style,store?3:glass?10:5,store?1:glass?10:5,i)))
 }
 const panels={}
 for(const [key,img] of Object.entries(materials))if(key!=='trees')panels[key]=tile(img)
 const leaf=materials.trees?materials.trees.slice(0,3).map(tile):trees.map(tile)
 // Unequal, drooping fronds with separate leaflets and a sunlit central rib.
 const palm=tile(materials.trees?.[3]||palmArt)
 const flag=tile(pennant)
 const noise=asset(512,512,g=>{
  const data=g.createImageData(512,512)
  for(let i=0;i<data.data.length;i+=4){
   data.data[i]=random()*255;data.data[i+1]=128;data.data[i+2]=random()*255;data.data[i+3]=255
  }
  for(let n=8;n<=512;n*=2){
   const values=Float32Array.from({length:n*n},()=>random()-.5)
   const at=(u,v)=>values[(u%n)+n*(v%n)],ease=t=>t*t*(3-2*t)
   for(let j=0;j<512;j++)for(let i=0;i<512;i++){
    let a=i*n/512,b=j*n/512,u=floor(a),v=floor(b),p=ease(a-u),q=ease(b-v)
    let f=(1-q)*((1-p)*at(u,v)+p*at(u+1,v))+q*((1-p)*at(u,v+1)+p*at(u+1,v+1))
    data.data[4*(j*512+i)+1]+=f*170*Math.pow(8/n,.72)
   }
  }
  g.putImageData(data,0,0)
 })
 return {tiles,random,shops,finishes,panels,leaf,palm,flag,noise,label}
}

// World-space road wear shared by both renderers. Keep markings and stops legible.
function roadWear(g){
 g.save();g.clip('evenodd')
 g.strokeStyle='#101a2a42';g.lineWidth=1.7;g.stroke()
 for(const e of physical){
  if(e.len<4)continue
  for(let lane=0;lane<e.lanes;lane++){
   const center=e.r*((2*lane+1)/e.lanes-1)
   for(const wheel of [-.79,.79]){
    const off=center+wheel
    g.beginPath();g.moveTo(...at(e,0,off));g.lineTo(...at(e,e.len,off))
    for(const width of [1.24,.67,.34]){
     g.strokeStyle='#1016230e';g.lineWidth=width;g.stroke()
    }
   }
   const n=abs(round(e.x*43+e.z*19+lane*73))
   if(e.len>15&&n%3===0){
    const along=3+(n%97)/97*(e.len-9)
    g.beginPath();g.moveTo(...at(e,along,center+.38));g.lineTo(...at(e,along+2+n%4,center+.38))
    g.lineWidth=1.79;g.strokeStyle='#12192922';g.stroke()
    g.beginPath();g.arc(...at(e,along+1,center+.38),.37,0,T)
    g.fillStyle='#192131bb';g.fill()
   }
  }
 }
 g.restore()
}
function groundPlan(){
 return asset(2048,2048,g=>{
  g.translate(1024,1024);g.scale(2,2)
  function path(ring){
   g.moveTo(...ring[0]);for(let p of ring)g.lineTo(...p);g.closePath()
  }
  g.fillStyle='#c4bbac';g.fillRect(-512,-512,1024,1024)
  for(let [ring,water] of district.parks){
   g.beginPath();path(ring);g.fillStyle=water?'#638c97':'#71914b';g.fill()
  }
  g.beginPath();g.moveTo(...westApproach[0])
  for(const p of westApproach.slice(1))g.lineTo(...p)
  g.lineWidth=10;g.strokeStyle='#616974';g.stroke()
  g.setLineDash([3,3]);g.lineWidth=.16;g.strokeStyle='#e0ded6';g.stroke();g.setLineDash([])
  g.beginPath()
  for(let ring of district.curbs)path(ring)
  g.fillStyle='#53555a';g.fill('evenodd')
  roadWear(g)
  for(const {e,bounds:[lo,hi,start,end]} of bays){
   g.beginPath();path([at(e,lo,start),at(e,hi,start),at(e,hi,end),at(e,lo,end)])
   g.fillStyle='#928479';g.fill()
  }
  for(const [x,z,,radius] of squares){
   g.fillStyle='#79944c';g.beginPath();g.arc(x,z,radius,0,T);g.fill()
  }
  // Alpha is an ambient occlusion channel, independent of the moving camera.
  g.globalCompositeOperation='destination-out'
  g.beginPath()
  for(const [ring] of district.blocks)path(ring)
  for(const width of [8,4,2,1]){
   g.lineWidth=width;g.strokeStyle='#0000002e';g.stroke()
  }
  for(let [u,b] of props){
   let shade=g.createRadialGradient(u,b,0,u,b,3)
   shade.addColorStop(0,'#000000cf');shade.addColorStop(1,'#00000000')
   g.fillStyle=shade;g.fillRect(u-3,b-3,6,6)
  }
 })
}

// Each vertex contains position, UV, normal, RGB, shader material and texture layer.
// Group by neighbourhood and detail range, so small fittings are culled in batches.
function streetGeometry(art){
 const {random,shops,finishes,panels,leaf,palm,flag,label}=art
 const groups=new Map(),palette=new Map()
 let batch
 function group(u,b,range=125){
  const x=floor(u/60)*60+30,z=floor(b/60)*60+30,key=x+'/'+z+'/'+range
  if(!groups.has(key))groups.set(key,{x,z,range,used:0})
  batch=groups.get(key)
 }
 function quad(A,B,C,D,col,kind=0,id=0,w=1,h=1,u0=0){
  if(!palette.has(col))palette.set(col,[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)))
  const rgb=palette.get(col)
  let x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],a=D[0]-A[0],b=D[1]-A[1],d=D[2]-A[2]
  let nx=y*d-z*b,ny=z*a-x*d,nz=x*b-y*a,len=hypot(nx,ny,nz)||1
  // 24 bytes per vertex, four vertices per indexed quad. Grow each
  // neighbourhood in typed memory to avoid large arrays of JS doubles.
  if(!batch.bytes||batch.bytes.length<batch.used+96){
   const bytes=new Uint8Array(batch.bytes?batch.bytes.length*2:1536)
   if(batch.bytes)bytes.set(batch.bytes)
   batch.bytes=bytes;batch.pos=new Float32Array(bytes.buffer);batch.short=new Int16Array(bytes.buffer)
  }
  const {bytes,pos,short}=batch
  function vertex(p,u,v){
   const i=batch.used
   pos[i/4]=p[0];pos[i/4+1]=p[1];pos[i/4+2]=p[2]
   short[i/2+6]=round(u*1024);short[i/2+7]=round(v*1024)
   bytes[i+16]=round(nx*127/len);bytes[i+17]=round(ny*127/len);bytes[i+18]=round(nz*127/len)
   bytes[i+19]=rgb[0];bytes[i+20]=rgb[1];bytes[i+21]=rgb[2]
   bytes[i+22]=kind;bytes[i+23]=id;batch.used+=24
  }
  vertex(A,u0,0);vertex(B,w,0);vertex(C,w,h);vertex(D,u0,h)
 }
 const white='#ffffff',steel='#4e5b62'
 function prism(p,a,b,low,high,back,front,col){
  quad(p(a,high,front),p(b,high,front),p(b,low,front),p(a,low,front),col)
  quad(p(b,high,back),p(a,high,back),p(a,low,back),p(b,low,back),col)
  quad(p(a,high,back),p(a,high,front),p(a,low,front),p(a,low,back),col)
  quad(p(b,high,front),p(b,high,back),p(b,low,back),p(b,low,front),col)
  quad(p(a,high,back),p(b,high,back),p(b,high,front),p(a,high,front),col)
  quad(p(a,low,front),p(b,low,front),p(b,low,back),p(a,low,back),col)
 }
 function board(p,a,b,low,high,r,id){
  quad(p(a,high,r),p(b,high,r),p(b,low,r),p(a,low,r),white,5,id,-1)
 }
 const axis=(u,b,dx=1,dz=0)=>(s,y,r)=>[u+dx*s+dz*r,y,b+dz*s-dx*r]
 for(let {u,b,l,d,len,height,k,style,awning,index,bottom,use,label:name} of walls){
  // Leave space for the colonnade on the curved southern facade.
  if(name==='מגדל משה אביב'&&index>=1&&index<=5)height=227
  const p=axis(u,b,(l-u)/len,(d-b)/len)
  const mid=len/2,base=bottom||min(4.2,height*.72),floors=max(1,round((height-base)/3.54))
  const glass=['azure','mirror','silver','grid','sapphire'].includes(style)
  const material=style==='sapphire'&&index<5?'stone':style
  const variant=(index+k)%2
  const [upper,ground]=finishesFor(material,use,k)
  const finish=panels[upper]??finishes[material][variant]
  const cols=max(1,round(len/(glass?1.54:2.94)))
  const stone=['#f1e4d3','#fffcf5','#eaeaea','#e2d4c2','#fff7ed'][k%5]
  group((u+l)/2,(b+d)/2,height>34?630:268)
  quad(p(0,height,0),p(len,height,0),p(len,base,0),p(0,base,0),glass?white:stone,glass?3:2,finish,panels[upper]?max(.4,round(len/(glass?11:15))):cols/(glass?10:5),panels[upper]?floors/3:floors/(glass?10:5))
  if(bottom){
   const rounded=name==='בית גיבור ספורט'
   const spacing=rounded?3.65:7.1
   for(let y=bottom;y<height-.6;y+=spacing)
    quad(p(0,y+.54,.12),p(len,y+.54,.12),p(len,y,.12),p(0,y,.12),rounded?'#d9e0e4':'#47708a')
   prism(p,0,len,height-.48,height+.28,-.22,rounded?.42:1.15,'#c5d3d6')
   continue
  }
  quad(p(0,base,0),p(len,base,0),p(len,0,0),p(0,0,0),white,2,panels[ground]??finishes[glass||use==='homes'||use==='offices'?'lobby':'shop'][variant],panels[ground]?max(.35,round(len/15)):max(1,round(len/3.8))/3,1)
  if(len<1.5)continue
  // Skip detail on interior elevations well away from the playable streets.
  let roadDistance=Infinity
  const mx=(u+l)/2,mz=(b+d)/2
  for(const e of physical){
   if(abs(e.x-mx)>e.len+55||abs(e.z-mz)>e.len+55)continue
   const t=clamp((mx-e.x)*e.dx+(mz-e.z)*e.dz,0,e.len)
   roadDistance=min(roadDistance,hypot(mx-e.x-e.dx*t,mz-e.z-e.dz*t)-e.r)
   if(roadDistance<31)break
  }
  if(len<45&&roadDistance>46)continue
  group(u,b,160)
  prism(p,0,len,base-.13,base+.22,-.01,.39,glass?'#8297a1':stone)
  prism(p,0,len,height-.24,height+.24,-.08,.25,glass?'#bacbd0':stone)
  // Rooftop mechanical rooms break the silhouette of the older blocks.
  if(!glass&&len>11&&index%2===0){
   prism(p,mid-2.9,mid+2.9,height,height+2.26,-4,-1.6,'#d0c6b7')
   prism(p,mid-3,mid+3,height+2.2,height+2.4,-4.2,-1.4,'#807e77')
   prism(p,mid+1,mid+1.07,height+2.4,height+4.6,-2,-1.92,steel)
  }
  if(name?.startsWith('גינדי הייטס')&&len>9){
   for(let y=base+3.4;y<height-2;y+=3.55){
    prism(p,1,len-1,y-.17,y+.08,.02,1.16,'#ded9ca')
    quad(p(1,y+.93,1.17),p(len-1,y+.93,1.17),p(len-1,y+.08,1.17),p(1,y+.08,1.17),'#789397')
   }
  }
  if(use==='trade'&&len>6&&height<34){
   // Condensers and shadowed ventilation grilles on older office fronts.
   for(let j=0;j<min(floors-1,5);j++){
    const y=base+.45+j*(height-base)/floors,s=1.5+(len-3)*((k+j*3)%7)/7
    prism(p,s-.5,s+.5,y,y+.62,0,.62,'#d3cec0')
    for(let f=0;f<4;f++){
     const v=y+.08+.13*f
     quad(p(s-.41,v,.63),p(s+.19,v,.63),p(s+.19,v+.07,.63),p(s-.41,v+.07,.63),'#666760')
    }
   }
  }
  if(glass&&len>6){
   for(let t=0;t<len;t+=len/Math.ceil(len/5.8)){
    prism(p,t,t+.22,0,height,0,.37,k%2?'#9eafb2':'#d3d6d0')
   }
   if(name&&len>10)board(p,mid-4,mid+4,base+.55,base+1.99,.42,label(name,'#223748','#ffffff'))
  }
  group(u,b,78)
  if(!glass&&len>5&&roadDistance<31){
   for(let f=1;f<floors;f++){
    const y=base+(height-base)*f/floors
    if(k%3!==2||f%2===0)prism(p,0,len,y-.12,y+.11,0,.29,stone)
    if((use==='homes'||!use&&k%3===0)&&len>8){
     // Projecting balconies, slab, balustrade and top rail.
     for(let t=1;t+3.8<len;t+=8.7){
      prism(p,t,t+3.8,y-.17,y+.04,0,1.19,stone)
      prism(p,t,t+3.8,y+.04,y+.57,1.08,1.19,stone)
      prism(p,t,t+3.8,y+.93,y+.99,1.09,1.17,steel)
      for(let j=0;j<5;j++){
       const a=t+j*.93
       quad(p(a,y+.93,1.15),p(a+.045,y+.93,1.15),p(a+.045,y+.57,1.15),p(a,y+.57,1.15),steel)
      }
     }
    }
   }
  }
  if(use==='homes'||use==='garage'||use==='offices'){
   if(len>7){
    for(let t=1;t<len;t+=5.5)prism(p,t-.2,t+.2,0,base,0,.45,stone)
    if(use==='garage'&&index%2===0){
     prism(p,mid-3,mid+3,0,3.1,0,.25,'#243039')
     for(let j=0;j<16;j++)prism(p,mid-3,mid+3,j*.18,j*.18+.045,.24,.29,'#52616b')
    }
   }
   continue
  }
  if(len<5.3)continue
  const n=Math.ceil(len/10),span=len/n
  for(let j=0;j<n;j++){
   const t=span*j,s=t+span/2
   prism(p,t,t+.35,0,base,0,.35,glass?'#a2afb2':stone)
   if(glass&&!name&&j%2===1)continue
   let image=name&&j===0?label(name,'#233748'):shops[(k*3+index+j+floor(abs(u)))%shops.length]
   let size=min(2.58,span*.44)
   prism(p,s-size,s+size,3.15,4.1,.02,.23,'#262c2f')
   board(p,s-size,s+size,3.15,4.1,.25,image)
   if(awning||!glass&&(j+k)%2){
    const cloth=awning||['#28584f','#ad4631','#2e4357','#d69c47'][k%4]
    const width=span-.42
    for(let a=0;a<10;a++){
     const left=t+.36+a*width/10,right=left+width/10
     const tone=a%2&&k%2?'#efdfc3':cloth
     quad(p(left,3.11,0),p(right,3.11,0),p(right,2.72,1.55),p(left,2.72,1.55),tone)
     quad(p(left,2.72,1.55),p(right,2.72,1.55),p(right,2.51,1.55),p(left,2.51,1.55),tone)
    }
   }else prism(p,t+.32,t+span,2.93,3.09,0,1.37,steel)
  }
 }
 // Recessed circular crown above the rounded end of Moshe Aviv Tower.
 group(70,298,630)
 for(let i=0;i<18;i++){
  const angle=(i+.5)*T/36,x=70+14.6*cos(angle),z=298+14.6*sin(angle)
  const p=axis(x,z,-sin(angle),cos(angle))
  prism(p,-1.28,1.28,234.5,235.5,-.9,.85,'#e0e2db')
  prism(p,-1.28,1.28,227,234.5,-.95,-.7,'#334654')
  prism(p,-.31,.31,227,234.5,-.72,.45,'#e5e4da')
 }
 for(const [u,b,letter] of stationEntrances){
  group(u,b,168)
  const p=axis(u,b)
  prism(p,-6,6,3.51,3.8,-2,2,'#fff9e9')
  prism(p,-5.8,5.8,.01,.15,-1.8,1.8,'#253442')
  for(const side of [-1,1]){
   const r=side*1.8
   const end=axis(u+side*6,b,0,1)
   const stationSign=label('אבא הלל · '+letter,'#174968',white,'ABBA HILLEL  /  '+letter)
   for(const t of [-1.95,1.7])prism(end,t,t+.25,0,3.5,-.09,.09,"#b3c1c4")
   board(end,-2*side,2*side,2.6,3.5,.02*side,stationSign)
   prism(end,-2,2,3.48,3.57,-.04,.04,'#cc3547')
   for(const x of [-5,0,5])prism(p,x-.12,x+.12,0,3.6,r-.1,r+.1,'#dbe1de')
   prism(p,-5.8,5.8,.15,1.12,r-.06,r+.06,'#60828a')
   prism(p,-5.8,5.8,1.12,1.2,r-.09,r+.09,'#c7d6d9')
   prism(p,-6,6,3.45,3.54,r-.2,r+.2,'#cc3547')
   board(p,-2.55*side,2.55*side,2.47,3.45,side*1.96,stationSign)
  }
  for(let i=0;i<10;i++)prism(p,-4+i*.4,-3.6+i*.4,.15,1.05-i*.09,-1.6,1.6,'#9caeb1')
 }
  for(const [x,z] of forkLights){
  group(x,z,145)
  const p=axis(x,z,0,1)
  prism(p,-.075,.075,0,7,-.075,.075,steel)
  for(const s of [-1,1]){
   for(let i=0;i<2;i++){
    const r=i?.065:-.065
    quad(p(0,6.92,r),p(s*2.6,8.15,r),p(s*2.6,8.31,r),p(0,7.08,r),steel)
   }
   prism(p,s*2.25-.35,s*2.25+.35,8.06,8.18,-.16,.16,steel)
  }
 }
 {
  const {x,z,dx,dz}=busStop,p=axis(x,z,dx,dz)
  group(x,z,140)
  prism(p,-2.8,2.8,2.55,2.71,-1,1,'#384951')
  for(const t of [-2.6,0,2.6])prism(p,t-.06,t+.06,0,2.6,-.99,-.86,steel)
  prism(p,-2.6,2.6,.43,.54,-.85,-.32,'#ab9276')
  prism(p,2.56,2.65,0,2.59,.79,.88,steel)
  prism(p,1.84,2.68,1.98,2.49,.88,.95,'#edae22')
  board(p,-2,2,2.08,2.55,.94,label('ז׳בוטינסקי','#213941'))
 }
 for(const {x,z,span,paint,caption} of crossings){
  group(x,z,268)
  const p=axis(x,z,0,1)
  for(const s of [-span,span])prism(p,s-.32,s+.32,0,5.7,-.48,.48,paint)
  prism(p,-span-.42,span+.42,5.5,5.89,-1.65,1.65,paint)
  for(let t=-span;t<span;t+=1.75)prism(p,t,t+.1,5.89,8.18,-1.52,1.52,paint)
  for(const side of [-1,1]){
   const r=side*1.58
   prism(p,-span,span,7.95,8.15,r-.08,r+.08,paint)
   prism(p,-span,span,6.83,6.91,r-.06,r+.06,paint)
   const panel=label(caption,side<0?'#155376':'#463975','#fff9dd','RAMAT GAN    /    BURSA')
   board(p,-8*side,8*side,5.96,8.02,side*1.68,panel)
   for(let t=-span;t<span;t+=.22){
    if(abs(t)>8)quad(p(t,7,r),p(t+.034,7,r),p(t+.034,5.8,r),p(t,5.8,r),paint)
   }
  }
 }
 for(const {x,z,dx,dz} of rails){
  group(x,z,105)
  const p=axis(x,z,dx,dz)
  for(const h of [.14,.88])prism(p,-1,1,h,h+.07,-.042,.042,'#264139')
  for(let t=-1;t<1;t+=.2)quad(p(t,.9,0),p(t+.034,.9,0),p(t+.034,.06,0),p(t,.06,0),'#25453d')
 }
 // Stone drum and a pair of curved bronze ribbons between the Shanti palms.
 group(-213.9,235.1,145)
 const polar=(i,r,h)=>[-213.9+r*cos(i*T/32),h,235.1+r*sin(i*T/32)]
 for(let i=0;i<32;i++){
  quad(polar(i,3,.5),polar(i+1,3,.5),polar(i+1,3,0),polar(i,3,0),'#514d49')
  quad(polar(i,3,.5),polar(i+1,3,.5),polar(0,0,.5),polar(0,0,.5),'#cec1a7')
 }
 for(const side of [-1,1]){
  const curve=(t,w)=>[-213.9+side*(1.8-2*sin(PI*t)+w),.5+4*t,235.1+side*(.7*cos(PI*t)+w)]
  for(let i=0;i<24;i++){
   const a=i/24,b=(i+1)/24
   quad(curve(a,0),curve(a,.28),curve(b,.28),curve(b,0),i<9?'#b38249':'#966033')
   quad(curve(a,.28),curve(a,.34),curve(b,.34),curve(b,.28),'#edbe78')
  }
 }
 function road(e,t,y,r){const [x,z]=at(e,t,r);return [x,y,z]}
 function stripe(e,start,end,left,right,col,y=.018){
  quad(road(e,start,y,left),road(e,start,y,right),road(e,end,y,right),road(e,end,y,left),col,6)
 }
 const ivory='#faf6e6'
 for(let e of kerbs){
  group(e.x,e.z,145)
  const point=(s,y,r)=>road(e,s,y,r)
  const neutral=squares.some(([x,z,,r])=>hypot(e.x-x,e.z-z)<r+2)
  for(let t=0;t<e.len;t+=1.25){
   let end=min(t+1.25,e.len),col=t%2.5===0?(neutral?'#3a4044':'#bf382e'):ivory
   stripe(e,t,end,-.24,.01,col,.13)
   quad(point(t,.13,.01),point(end,.13,.01),point(end,0,.01),point(t,0,.01),col)
  }
  stripe(e,0,e.len,.21,.31,'#eac474')
 }
 for(const e of physical){
  group((e.x+e.u)/2,(e.z+e.b)/2,144)
  let lanes=e.name==='היצירה'&&e.len>100?2:e.lanes
  for(let i=1;i<lanes;i++){
   const r=(2*i/lanes-1)*e.r
   for(let t=0;t<e.len;t+=6)stripe(e,t,min(t+2.94,e.len),r-.073,r+.073,ivory)
  }
  if(e.one&&e.len>31){
   for(let i=0;i<lanes;i++){
    let t=e.len*.54,r=e.r*((2*i+1)/lanes-1)
    stripe(e,t-2,t,r-.105,r+.105,ivory)
    quad(road(e,t,.018,r-.49),road(e,t,.018,r+.49),road(e,t+1.25,.018,r),road(e,t+1.25,.018,r),ivory,6)
   }
  }
 }
 for(let {e,bounds:[lo,,start,end],x,z} of bays){group(x,z,110);stripe(e,lo,lo+.09,start,end,ivory)}
 for(const e of fixtures){
  group(e.u,e.b,132)
  for(let r=-e.r+.32;r<e.r-.45;r+=.91)stripe(e,e.len-1.36,e.len+1.36,r,r+.48,ivory,.023)
 }
 for(const {e,x,z,hx,hz} of signals){
  group(x,z,132)
  stripe(e,e.len-2.65,e.len-2.3,-e.r,e.r,ivory)
  const length=hypot(hx-x,hz-z),arm=axis(x,z,(hx-x)/length,(hz-z)/length)
  prism(arm,-.08,.08,0,5.7,-.08,.08,steel)
  prism(arm,0,length,5.54,5.7,-.08,.08,steel)
  const p=axis(hx,hz,-e.dz,e.dx)
  prism(p,-.36,.36,4,5.74,-.16,.16,'#17212a')
  for(let i=0;i<3;i++){
   const h=5.4-i*.52,pt=j=>p(.208*cos(j*T/12),h+.208*sin(j*T/12),-.17)
   for(let j=0;j<12;j++)quad(pt(j),pt(j+1),p(0,h,-.17),p(0,h,-.17),['#ff3022','#ffae10','#1cff8d'][i],11,e.lightOffset,i,0,i)
   prism(p,-.245,.245,h+.207,h+.25,-.48,-.16,'#161d23')
  }
 }


 const english={'ביאליק':'BIALIK','אבא הלל':'ABBA HILLEL','היצירה':'HAYETSIRA','מנחם בגין':'MENAHEM BEGIN','הרי הגלעד':'HAREY HAGILAD'}
 for(const {e,t,x:u,z:b} of lights){
   group(u,b,132)
   const p=axis(u,b,-e.dz,e.dx)
   prism(p,-.075,.075,0,7.4,-.075,.075,'#667279')
   prism(p,-.13,.13,0,.91,-.13,.13,'#404d54')
   prism(p,-2.2,.02,7.3,7.42,-.06,.06,steel)
   prism(p,-2.62,-1.7,7.16,7.35,-.23,.23,steel)
   prism(p,-2.49,-1.8,7.13,7.17,-.18,.18,'#fdf5e2')
   if(e.name&&t===11){
    let id=label(e.name,'#15518a','#ffffff',english[e.name])
    board(p,1.42,-1.42,2.67,3.39,-.12,id)
    board(p,-1.42,1.42,2.67,3.39,.12,id)
   }
   if(e.name==='היצירה'||e.name==='ביאליק'||e.name==='אבא הלל'){
    quad(p(-1.42,5.39,0),p(-.06,5.76,0),p(-.06,4.81,0),p(-1.42,4.43,0),white,5,flag)
    prism(p,-.12,.12,3.92,4.19,-.12,.12,'#286095')
   }
 }
 for(const {e,t,x:u,z:b} of furniture){
   group(u,b,69)
   let p=axis(u,b,e.dx,e.dz)
   if(t%24===6){
    for(let j of [-.75,.75]){
     prism(p,j-.06,j+.06,0,.48,-.27,.26,steel)
     prism(p,j-.06,j+.06,.41,.96,-.28,-.19,steel)
    }
    for(let j=0;j<3;j++){
     prism(p,-1,1,.43,.51,j*.18-.23,j*.18-.065,'#a1623b')
     prism(p,-1,1,.58+j*.132,.69+j*.132,-.205,-.13,'#ad7047')
    }
   }else{
    prism(p,-.26,.26,0,.97,-.25,.25,'#234947')
    prism(p,-.28,.28,.88,1,-.27,.27,'#152b30')
    prism(p,-.27,.27,.71,.84,-.26,.26,'#111e25')
   }
 }
 for(const {e,x:u,z:b} of bollards){
   group(u,b,59)
   const p=axis(u,b,e.dx,e.dz)
   prism(p,-.07,.07,0,.74,-.07,.07,'#344450')
   prism(p,-.075,.075,.59,.67,-.075,.075,'#e9eadc')
 }
 // Local coordinates in metres for a seven metre tree. Rotate and scale
 // these shared meshes per planting instead of storing a forest of copies.
 const forest=art.forest=[],models=new Map()
 function model(type,img){
  if(models.has(type))return models.get(type)
  const near={used:0,tree:true,range:0},far={used:0,tree:true,range:0}
  groups.set('tree'+type,near);groups.set('outline'+type,far)
  batch=far
  const palmTree=type==='palm'||type==='cycad',low=type==='hedge'
  const r=low?7.4:type==='cycad'?4.6:palmTree?2.38:3.36
  quad([-r,7,0],[r,7,0],[r,0,0],[-r,0,0],'#ffffef',4,img)
  batch=near
  let seed=8543+img*71
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const move=([x,y,z],a,r,h)=>[x+r*cos(a),y+h,z+r*sin(a)]
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
  const unit=p=>{const l=hypot(...p)||1;return p.map(v=>v/l)}
  function wood(a,b,r,s,n=5){
   const d=unit(b.map((v,i)=>v-a[i]))
   const u=unit(cross(d,abs(d[0])<.9?[1,0,0]:[0,0,1])),v=cross(d,u)
   const point=(p,w,j)=>p.map((x,i)=>x+w*(u[i]*cos(T*j/n)+v[i]*sin(T*j/n)))
   for(let j=0;j<n;j++)quad(point(a,r,j),point(a,r,j+1),point(b,s,j+1),point(b,s,j),palmTree?'#8d7659':'#786450',12)
  }
  if(palmTree){
   const cycad=type==='cycad',head=[.09,cycad?1.9:5.13,0]
   wood([0,0,0],head,cycad?.68:.175,cycad?.52:.13,11)
   if(!cycad)for(let j=0;j<34;j++){
    const r=.18-j*.0013
    wood(mix([0,0,0],head,j/34),mix([0,0,0],head,(j+1)/34),r,r+.019,9)
   }
   for(let j=0;j<25;j++){
    const a=j*2.4+rand()*.29,len=(cycad?4.15:2.26)*(1-j*.023)*(.88+rand()*.24)
    const lift=cycad?2.1+j*.16:1.02+j*.145+rand()*.51
    const arc=t=>move(head,a,len*t,lift*t-2.45*t*t)
    const color=j<4?'#827447':j<16?'#486337':'#7e923e'
    for(let k=0;k<7;k++)wood(arc(k/7),arc((k+1)/7),.043-.005*k,.038-.005*k,3)
    for(let i=2;i<31;i++)for(const side of [-1,1]){
     const t=i/31,p=arc(t),w=(cycad?1:.48)*sin(PI*t)**.54
     const q=move(p,a+side*1.12,w,-w*(.32+rand()*.7))
     quad(p,arc(t+.041),move(q,a,.056,0),q,color,13)
    }
   }
  }else{
   const purple=img===leaf[2],spread=low?2.15:img===leaf[1]?.96:1.12
   const joint=[.115,low?.3:1.94,-.06],top=[-.18,low?3.55:4.83,.18]
   if(!low)wood([0,0,0],[.02,.42,0],.27,.176,10)
   wood([.02,low?0:.39,0],joint,.18,.155,10)
   wood(joint,top,.163,.055,8)
   const greens=img===leaf[1]?['#25462c','#38552a','#526832','#708435','#96a343']:['#234332','#38562a','#526d32','#769238','#a7b449']
   for(let j=0;j<15;j++){
    const angle=j*2.4+rand()*.25,t=j/15
    const start=mix(joint,top,t*.9)
    const elbow=move(start,angle,spread*(.53+rand()*.42)*(1-t*.65),.68+rand()*.54)
    const end=move(elbow,angle+.28,spread*(.95+rand()*.35)*(1-t**3),.55+rand()*.53)
    wood(start,elbow,.093-t*.046,.059,6);wood(elbow,end,.062,.024)
    for(let k=0;k<6;k++){
     const dir=angle+k*2.4,base=mix(elbow,end,.42+rand()*.58)
     const tip=move(base,dir,spread*(.48+rand()*.45),rand()*1.18-.13)
     wood(base,tip,.031,.008,4)
     for(let m=0;m<6;m++){
      const a=dir+m*2.4,p=mix(base,tip,.56+rand()*.44)
      const q=move(p,a,spread*(.25+rand()*.42),rand()*.69-.24)
      wood(p,q,.011,.003,3)
      for(let i=0;i<14;i++){
       const origin=mix(p,q,i/14),b=a+(i%2?1:-1)*(.64+rand())
       const size=.15+rand()*.17,mid=move(origin,b,size*.52,.045)
       const light=clamp(floor((origin[1]-3)*.72+rand()*3-.6),0,4)
       const tint=purple&&rand()<.17?'#b398d2':greens[light]
       quad(origin,move(mid,b+PI/2,size*.31,.053*rand()),move(origin,b,size,.14*rand()-.12),move(mid,b-PI/2,size*.31,-.04),tint,13)
      }
     }
    }
   }
  }
  const shape={near,far}
  models.set(type,shape)
  return shape
 }
 function plant(u,b,h,type,img){
  const angle=u*4.7+b*1.9
  forest.push({u,b,h,cs:cos(angle),sn:sin(angle),...model(type,img)})
 }
 const planting=[...props.map(([x,z])=>[x,z]),[-54,85],[-59,87],[-58,82],...plantings]
 for(let [u,b,kind] of planting){
  let tall=hypot(u+214,b-235)<3||random()<.15,h=tall?7.9+random()*3.2:5.1+random()*3.55
  if(kind){
   tall=kind==='palm'||kind==='cycad'
   h=kind==='cycad'?1.85:kind==='hedge'?1.16:kind==='palm'?10.3:8.4
  }
  const img=tall?palm:leaf[floor(random()*leaf.length)]
  const type=tall?kind==='cycad'?'cycad':'palm':kind==='hedge'?'hedge':img
  plant(u,b,h,type,img)
  if(kind)continue
  group(u,b,55)
  let p=axis(u,b)
  if(sidewalk(u,b,1.16))prism(p,-.81,.81,0,.09,-.81,.81,'#6b634f')
  if(random()>.57&&sidewalk(u,b,1.18)){
   prism(p,-.82,.82,.06,.46,-.82,.82,'#aba290')
   plant(u,b,1.18,'hedge',leaf[1])
  }
 }
 return [...groups.values()].filter(g=>g.used)
}
