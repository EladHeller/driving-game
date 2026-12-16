'use strict'
const $=x=>document.getElementById(x),canvas=$('view'),c=canvas.getContext('2d',{alpha:false}),{sin,cos,abs,min,max,PI,hypot,round,floor}=Math,T=PI*2,clamp=(n,a,b)=>max(a,min(b,n))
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
function streetPoles(){
 const e=edges[district.start]
 for(let i=0;i<6;i++){
  const [u,b]=at(e,27+i*16.5,i%2?8.85:-8.6)
  add(u,b,3,()=>{
   let [p,q,d]=proj(u,0,b)
   if(d<.7)return
   const s=F/d,k=i%2?1:-1
   line([[p,q],[p,q-6.8*s],[p+k*1.8*s,q-7.5*s]],'#70757a',max(1,s*.085))
   rect(p+k*1.8*s-.42*s,q-7.55*s,s*.85,s*.13,'#555c62')
   c.save();c.translate(p,q-5*s);c.rotate(-k*.32)
   c.drawImage(pennant,k>0?0:-1.16*s,0,1.16*s,.84*s);c.restore()
  })
 }
}
const {edges,at,match,wrap,missions}=network
const titles=['מגדל משה אביב','בית אבגד','מגדל יהלום'],targets=missions.map(m=>m.goal)
let goal=targets[0],loc,nav,cars=[]
function origin(){
 const e = edges.find(edge => edge.name === 'ביאליק') || edges[district.start];
 
 ;[x,z] = at(e, 0); 
 a = e.angle;
 loc = match(x,z,a);
}
origin()
const walls=[],props=district.props.filter(([x,z])=>!(x>-93&&x< -63&&z> -152&&z<16)).map(([x,z])=>[x,z,pick(trees)]),kerbs=[],fixtures=[],paint=[]
const signs=new Map()
function sign(name){
 if(!signs.has(name))signs.set(name,asset(512,108,g=>{
  g.fillStyle='#145279';g.fillRect(0,0,512,108);g.strokeStyle='#e8f6ff';g.lineWidth=5;g.strokeRect(5,5,502,98)
  g.fillStyle='white';g.textAlign='center';g.font='bold 66px Arial';g.fillText(name,256,77,465)
 }))
 return signs.get(name)
}
for(let [ring,height,label,k] of district.blocks){
 const design=architecture(ring,height,label,k)
 for(let i=0;i<ring.length;i++){
  let [u,b]=ring[i],[l,d]=ring[(i+1)%ring.length],len=hypot(l-u,d-b)
  if(len<.15)continue
  walls.push({u,b,l,d,len,index:i,...design})
 }
}
for(let ring of district.curbs)for(let i=0;i<ring.length;i++){
 let [u,b]=ring[i],[l,d]=ring[(i+1)%ring.length],len=hypot(l-u,d-b)
 if(len<.05)continue
 kerbs.push({x:u,z:b,dx:(l-u)/len,dz:(d-b)/len,len})
}
const physical=edges.filter(e=>e.one||e.from<e.to||!e.next.length&&!e.prev.length||!edges.some(q=>q.from===e.to&&q.to===e.from))
const marked=new Set()
for(let e of physical){
 const key=e.to
 if(district.marks[key]!==undefined&&!marked.has(key)){
  marked.add(key);fixtures.push(e)
 }
 if(e.len>28||e.next.length>1&&e.name)paint.push(e)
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
function pavement(){
 rect(0,Y,W,H,grad(Y,H*.75,'#c5c3ba','#d8cebd','#bdb8ab'))
 for(let [p,water] of district.parks)if(hypot(p[0][0]-X,p[0][1]-Z)<170)face(p.map(([u,b])=>[u,0,b]),water?'#72a8b8':'#8fab67')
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
  for(let t=0;t<e.len;t+=2)strip(e,t,min(e.len,t+2),-.025,.27,t%4?'#fff7e9':'#b44239')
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
  if(e.signal){
   strip(e,e.len-2.65,e.len-2.3,-e.r,e.r,'#eeeae1')
   let [p,q]=at(e,e.len,e.r+.38)
   add(p,q,5,()=>signal(e,p,q))
  }
 }
}
function phase(e){let t=(time+(abs(e.dx)>abs(e.dz)?10:0))%20;return t<7?2:t<8.5?1:0}
function signal(e,u,b){
 if(e.dx*S-e.dz*C<.06)return
 let [p,q,d]=proj(u,0,b),[l,h,f]=proj(...[e.u,5.48,e.b])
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
function courts(){
 for(let {e,t,side,x,z} of bays){
  if(abs(z-Z)>100||abs(x-X)>100)continue
  strip(e,t-1.43,t+1.43,side*3.34,side*8.49,'#ac998e')
  strip(e,t-1.42,t-1.33,side*3.4,side*8.36,'#e5dfcd')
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
 const u=-57,b=85.3
 if(hypot(X-u,Z-b)>240)return
 const disc=(r,h,s)=>face(Array.from({length:36},(_,i)=>[u+r*cos(i*T/36),h,b+r*sin(i*T/36)]),s)
 disc(9.4,.04,'#afa99a');disc(9,.1,'#829853');disc(5,.13,'#56733a')
 for(let i=0;i<3;i++){
  const x=u+cos(i*T/3)*3,z=b+sin(i*T/3)*3
  add(x,z,4,()=>{
   const [p,q,d]=proj(x,0,z)
   if(d>1)c.drawImage(trees[i],p-3*F/d,q-7.8*F/d,6*F/d,7.8*F/d)
  })
 }
 for(let e of physical){
  if(e.name!=='היצירה'||e.z<38||e.z>112||!near(e,52))continue
  for(let t=1;t<e.len;t+=2.1){
   let [x,z]=at(e,t,e.r+.43)
   add(x,z,1,()=>{
    let [p,q,d]=proj(x,0,z)
    if(d<.6)return
    let s=F/d
    rect(p-.07*s,q-.84*s,.14*s,.84*s,'#505760')
    rect(p-.06*s,q-.78*s,.12*s,.08*s,'#d2d3d1')
   })
  }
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
  const {u,b,l,d,len,height,k,label,style,awning,index}=w
  let top=(height-eye)/min(az,bz),low=(height-eye)/max(az,bz),hidden=true
  for(let j=floor(left);j<right;j++)if(skyline[j]<top){hidden=false;break}
  if(hidden&&dist>30)continue
  for(let j=Math.ceil(left);j+1<=right;j++)skyline[j]=max(skyline[j],low)
  const nx=(d-b)/len,nz=(u-l)/len
  add((u+l)/2,(b+d)/2,len/2,()=>{
   const dark=nx>.25||nz>.65,base=min(4.2,height*.72)
   const glass=['azure','mirror','silver','grid','sapphire'].includes(style)
   const rows=max(1,round((height-base)/3.63)),cols=clamp(round(len/(glass?1.55:2.8)),1,40)
   const material=style==='sapphire'&&index<5?'stone':style
   const img=facadeTexture(material,dist>105?min(24,2*round(cols/2)):cols,rows,style==='sapphire'?(index===18?0:1):k%3)
   wall(u,b,l,d,base,height,img,dark)
   if(dist<105){
    wall(u,b,l,d,0,base,facadeTexture(awning||k%2?'shop':'lobby',clamp(round(len/4),1,14),1,k%4),dark)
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
   if(dist>95)face([[u,0,b],[l,0,d],[l,height,d],[u,height,b]],'rgba(208,222,235,'+min(.66,(dist-95)/730)+')')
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
function world(){
 X=x-.31*cos(a);Z=z-.31*sin(a);S=sin(a+look);C=cos(a+look);F=min(W*.65,H*1.09);Y=H*.445+min(1,v/12)*H*.008
 rect(0,0,W,Y+3,grad(0,Y,'#67b3e3','#c1e0ee','#ffefd8'))
 queue=[];pavement();courts();streetPoles();square();guides();facades()
 for(let e of paint){
  let [u,b]=at(e,e.len*.7,e.r+1)
  if(hypot(X-u,Z-b)>88)continue
  add(u,b,4,()=>{
   let [p,q,d]=proj(u,0,b)
   if(d<1)return
   let s=F/d
   line([[p,q],[p,q-6*s],[p+e.dz*1.7*s,q-6.24*s]],'#465560',max(1,.1*s))
   rect(p+e.dz*1.7*s-.55*s,q-6.32*s,1.1*s,.17*s,'#243440')
   if(e.name&&d<52)c.drawImage(sign(e.name),p-1.3*s,q-3.5*s,2.6*s,.56*s)
  })
 }
 for(let [u,b,img] of props){
  if(abs(u-X)>99||abs(b-Z)>99)continue
  let [p,q,d]=proj(u,0,b);if(d<1||p< -3*F/d||p>W+3*F/d)continue
  let s=F/d
  if(d<55)face(Array.from({length:12},(_,i)=>[u+1.4+1.75*cos(i*T/12),0,b+.5+1.3*sin(i*T/12)]),'#17233340')
  add(u,b,3,()=>c.drawImage(img,p-2.17*s,q-5.7*s,4.34*s,5.7*s))
 }
 for(let car of bays)if(!car.empty&&hypot(X-car.x,Z-car.z)<86)add(car.x,car.z,3,()=>vehicle(car))
 for(let car of cars)add(car.x,car.z,3,()=>vehicle(car))
 marker()
 queue.sort((a,b)=>b[0]-a[0]);for(let [,fn] of queue)fn()
}
function add(u,b,r,fn,dist){let [l,d]=local(u,b);if(d> -r&&d<580&&abs(l)<(d+r)*W/(2*F)+r)queue.push([dist??hypot(l,d),fn])}
function lamp(u,b,k){let [p,q,d]=proj(u,0,b),[l,h,e]=proj(u+k*3,8,b);if(min(d,e)<.6)return
 let s=F/d;line([[p,q],[p,q-7.6*s],[l,h]],'#454d52',max(.7,.13*s));rect(l-.46*s,h,.92*s,.15*s,'#243441')}
function phase(horizontal){let t=(time+(horizontal?10:0))%20;return t<7?2:t<8.5?1:0}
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
 projectCar(c,model,l,d,angle,F,W/2,Y,eye,o.brake,640,W,o.parked)
}
function plan(o){
 while(o.route.length<16){
  const last=o.route.at(-1)
  const options=last.next.map(i=>edges[i])
  const straight=options.slice().sort((a,b)=>abs(wrap(a.angle-last.angle))-abs(wrap(b.angle-last.angle)))[0]
  o.route.push(rnd()<.48&&!last.name.startsWith('כיכר')?straight:pick(options))
 }
}
function sample(o,d){
 let s=o.s+d
 for(let e of o.route){
  if(s<=e.len)return at(e,s,e.offset)
  s-=e.len
 }
 return at(o.route.at(-1),0)
}
function place(o){
 const [u,b]=sample(o,0),[l,d]=sample(o,3.5)
 o.x=u;o.z=b;o.a=Math.atan2(l-u,b-d)
}
function spawn(e,t,type){
 const o={s:t,route:[e],v:6,type,wait:0,id:cars.length}
 plan(o);place(o);cars.push(o)
}
function traffic(){
 cars=[]
 spawn(edges[district.start],39,0)
 for(let e of edges){
  if(e.len<14||rnd()>.42||e.id===district.start)continue
  let [u,b]=at(e,e.len*.4)
  if(hypot(u-x,b-z)<35||cars.some(o=>hypot(u-o.x,b-o.z)<23))continue
  spawn(e,e.len*.4,floor(rnd()*6))
 }
}
function driveAI(dt){
 for(let o of cars){
  let limit=10,t=-o.s
  for(let e of o.route){
   t+=e.len
   if(t>28)break
   if(e.signal&&phase(e)!==2&&t>2)limit=min(limit,Math.sqrt(8*max(0,t-5.5)))
   if(abs(wrap(e.angle-o.a))>.45)limit=min(limit,5.5)
  }
  const dx=sin(o.a),dz=-cos(o.a)
  function avoid(u,b,q){
   if(q){
    const ax=u-o.x,az=b-o.z,across=ax*dz-az*dx
    const facing=cos(q.a-o.a)
    if(abs(across)>2.1)return
    if(facing<.65){
     // At crossing approaches, only one driver yields to prevent mutual waiting.
     const along=ax*dx+az*dz,other=-ax*sin(q.a)+az*cos(q.a)
     if(other>0&&(along<other-.25||abs(along-other)<=.25&&o.id<q.id))return
     if(facing<-.8&&abs(across)>1.45)return
    }
   }
   const l=(u-o.x)*dx+(b-o.z)*dz
   if(l>.05&&l<23&&abs((u-o.x)*dz-(b-o.z)*dx)<2.25)limit=min(limit,Math.sqrt(max(0,l-6.3)*8))
  }
  avoid(x,z)
  for(let q of cars)if(q!==o&&abs(q.x-o.x)<24&&abs(q.z-o.z)<24)avoid(q.x,q.z,q)
  o.brake=limit<o.v||limit<.4;o.v=min(limit,o.v+dt*2.5)
  o.wait=o.v<.3?o.wait+dt:0
  if(o.wait>19&&hypot(o.x-x,o.z-z)>115){
   const e=pick(paint),pos=at(e,e.len*.5)
   if(hypot(pos[0]-x,pos[1]-z)>145&&cars.every(other=>hypot(other.x-pos[0],other.z-pos[1])>20)){
    o.route=[e];o.s=e.len*.5;o.wait=0;plan(o)
   }
  }
  o.s+=o.v*dt
  while(o.s>=o.route[0].len){o.s-=o.route.shift().len;plan(o)}
  place(o)
 }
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
function cockpit(){
 c.save()
 let s=min(W/1280,H/800),L=W/2
 for(let i of [1,-1]){
 c.save();if(i<0){c.translate(W,0);c.scale(-1,1)}
 poly([[0,0],[W*.132,0],[0,H*.68]],'#0a1016')
 poly([[0,0],[W*.113,0],[0,H*.57]],'#272d33')
 c.restore()}
 rect(0,0,W,H*.025,grad(0,H*.025,'#14191e','#090d12'))
 c.translate(L,H);c.scale(s,s)
 let w=W/(2*s)
 poly([[-w,0],[-w,-252],[-360,-266],[40,-270],[w,-249],[w,0]],grad(-271,-85,'#54606b','#252d35','#0c1016'))
 line([[-w,-212],[w,-209]],'#151b21',3)
 rect(235,-175,w,50,'#080c11',9)
 for(let i=0;i<5;i++)rect(244,-169+i*9,w,3,'#39434d')
 rect(231,-117,w,4,'#9dabb1');rect(231,-110,w,2,'#38bfae')
 c.beginPath();c.moveTo(-269,-96);c.quadraticCurveTo(-250,-285,-145,-290);c.quadraticCurveTo(0,-305,145,-290);c.quadraticCurveTo(243,-279,269,-96);c.fillStyle=grad(-302,-130,'#47505a','#0b1015','#191e25');c.fill()
 rect(-211,-251,422,191,'#080d13',67)
 let speed=round(abs(v)*3.6)
 function dial(p,n,lim){
 circle(p,-155,74,'#74838c');circle(p,-155,71,'#0d1720')
 for(let i=0;i<=40;i++){
 let A=2.45+i*.112
 line([[p+cos(A)*66,-155+sin(A)*66],[p+cos(A)*(i%5?61:55),-155+sin(A)*(i%5?61:55)]],i>33?'#fb7557':'#c4e0ea',i%5?1:2)
 if(i%5===0)txt(i*lim/40,p+cos(A)*45,-155+sin(A)*45,11)}
 let A=2.45+4.48*n/lim;line([[p,-155],[p+cos(A)*59,-155+sin(A)*59]],'#ff6640',3);circle(p,-155,7,'#697682')}
 dial(-120,.8+speed%28/8,8);dial(120,speed,160)
 txt(speed,0,-176,50);txt('km/h',0,-143,13,'#bacbd4');txt(gear>0?'D':'R',0,-219,18,'#65f4cb')
 c.translate(0,-54);c.rotate(steer*2.8)
 let arc=(r,width,col)=>{c.beginPath();c.arc(0,0,r,0,T);c.lineWidth=width;c.strokeStyle=col;c.stroke()}
 arc(230,44,'#06090d');arc(230,38,grad(-252,-159,'#616972','#262c31','#11151b'))
 c.setLineDash([4,4]);arc(215,1.5,'#8e9192');c.setLineDash([])
 for(let i of [-1,1]){
 poly([[i*216,-39],[i*70,-29],[i*62,67],[i*214,29]],'#15191f')
 line([[i*211,26],[i*110,28],[i*74,65]],'#9ba6ab',6)
 rect(i*153-38,-21,76,37,'#30373f',7);txt(i>0?'−    ◇    +':'‹    OK    ›',i*153,-3,13)}
 rect(-111,-54,222,153,grad(-55,40,'#444d55','#141a20'),48)
 line([[-24,-8],[0,-21],[24,-8],[0,9],[-24,-8]],'#c8d3dc',4);line([[-12,-9],[0,-1],[12,-9]],'#c8d3dc',3)
 c.restore()
}
let zoom=1,centerX=-70,centerZ=-46,mapScale=1
const baseMap=asset(2400,2400,g=>{
 g.scale(2,2);g.translate(660,640)
 g.fillStyle='#142736';g.fillRect(-660,-640,1200,1200)
 function shape(ring,col){g.beginPath();for(let pt of ring)g.lineTo(...pt);g.closePath();g.fillStyle=col;g.fill()}
 for(let [p,water] of district.parks)shape(p,water?'#1e6387':'#235047')
 for(let [p,h] of district.blocks)shape(p,h>48?'#375164':'#253e50')
 g.lineCap='round';g.lineJoin='round'
 for(let [kind,pts] of district.backdrop){
  g.strokeStyle=kind==='rail'?'#64717d':kind==='motorway'?'#3b5264':'#2b4253'
  g.lineWidth=kind==='rail'?1.4:kind==='motorway'?11:5
  g.beginPath();for(let p of pts)g.lineTo(...p);g.stroke()
 }
 for(let border of [true,false])for(let e of physical){
  g.strokeStyle=border?'#0c1d2c':e.lanes>=3?'#678298':'#50687c';g.lineWidth=2*e.r+(border?3:0)
  g.beginPath();g.moveTo(e.x,e.z);g.lineTo(e.u,e.b);g.stroke()
 }
 for(let e of physical)if(e.one&&e.len>16){
  g.save();g.translate(...at(e,e.len*.5));g.rotate(e.angle)
  g.beginPath();g.moveTo(-2,2);g.lineTo(0,-1.6);g.lineTo(2,2);g.strokeStyle='#b7cfdd';g.lineWidth=1.15;g.stroke();g.restore()
 }
})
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
 $('turn').textContent=free?'◇':near?'⚑':wrong?'↶':!turn?'⚑':turn.exit?'⟲':turn.angle>0?'↱':'↰'
 $('distance').textContent=free?loc.e.name||'מתחם הבורסה':near?'עצור ביעד':wrong?'הסתובב':turn&&turn.start<8?(turn.exit?'בכיכר':turn.angle>0?'פנה ימינה':'פנה שמאלה'):round(turn?.start??dist)+' מ׳'
 $('road').textContent=free?'רמת גן':wrong?'נגד כיוון הנסיעה':turn?.exit?'יציאה '+turn.exit+' · '+turn.name:turn?.name||titles[mode]
 let w=large?min(W*.93,H*1.15):min(W*.245,H*.34,320),r=large?min(H*.91,w*1.41):w*.76,P=large?(W-w)/2:W*.02,Q=large?(H-r)/2:H-r-(window.matchMedia?.('(pointer:coarse)').matches?max(H*.08,60*W/innerWidth):H*.04)
 if(large)rect(0,0,W,H,'#0a1722')
 c.save();c.translate(P,Q);rect(0,0,w,r,'#172633',17);c.clip()
 let scale=large?min(w/925,(r-78)/842)*zoom:w/216
 mapScale=scale
 c.save()
 if(large){c.beginPath();c.rect(0,34,w,r-65);c.clip()}
 c.translate(w*.5,large?r/2:r*.59);c.scale(scale,scale)
 if(!large){c.rotate(-a);c.translate(-x,-z)}else c.translate(-centerX,-centerZ)
 c.drawImage(baseMap,-660,-640,1200,1200)
 if(!free){c.lineCap='round';c.lineJoin='round';line(path,'#073736',8/scale);line(path,'#5df9cb',4.8/scale)}
 let used=[]
 if(large){
  const places=[[-420,200,'סבידור מרכז'],[-124,107,'מגדל ספיר'],[-71,229,'מגדל יהלום'],[-46,293,'בית אבגד'],[70,282,'מגדל משה אביב'],[-10,-444,'שנקר'],[-274,-34,'מגדל רוגובין'],[-382,34,'נתיבי איילון']]
  for(let [u,b,name] of places){
   if(zoom<1.35&&['בית אבגד','מגדל רוגובין'].includes(name)&&name!==titles[mode])continue
   let px=w/2+(u-centerX)*scale,py=r/2+(b-centerZ)*scale
   if(px<40||px>w-40||py<63||py>r-49)continue
   c.save();c.translate(u,b);c.scale(1/scale,1/scale)
   let active=name===titles[mode],color=active?'#62ffd1':'#f3d59f'
   circle(0,0,3.8,color);c.font='bold 13px Arial'
   let tw=c.measureText(name).width+14
   rect(-tw/2,-27,tw,20,'#102331ee',5);txt(name,0,-17,13,color)
   c.restore();used.push([px,py-15])
  }
 }
 for(let [u,b,name,ang] of labels){
  if(!large&&hypot(x-u,z-b)>98)continue
  let px=large?w/2+(u-centerX)*scale:w/2+((u-x)*cos(a)+(b-z)*sin(a))*scale
  let py=large?r/2+(b-centerZ)*scale:r*.59+((b-z)*cos(a)-(u-x)*sin(a))*scale
  if(px<26||px>w-26||py<(large?56:17)||py>r-43||hypot(x-u,z-b)*scale<30||used.some(([l,d])=>abs(px-l)<(large?68:80)&&abs(py-d)<(large?38:54)))continue
  used.push([px,py]);c.save();c.translate(u,b);let t=wrap(ang-(large?0:a));c.rotate(ang+(abs(t)>PI/2?PI:0));c.scale(1/scale,1/scale)
  c.font='bold '+(large?14:12)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;c.strokeStyle='#102331';c.strokeText(name,0,-10);c.fillStyle='#ebf5fb';c.fillText(name,0,-10);c.restore()
 }
 if(!free){circle(...goal,10/scale,'white');circle(...goal,7/scale,'#00ad80')}
 c.translate(x,z);c.rotate(a);c.scale(1/scale,1/scale)
 poly([[0,-15],[-11,11],[0,7],[11,11]],'#fff');poly([[0,-10],[-7,8],[0,4],[7,8]],'#298cf6');c.restore()
 rect(0,r-31,w,31,'#0c1824ed');txt(free?'רמת גן':titles[mode]+'  ·  '+round(dist)+' מ׳',w*.5,r-15,min(15,w/13))
 if(large){rect(0,0,w,34,'#0c1824ec');txt('מתחם הבורסה  ·  רמת גן',w/2,17,17);txt('↑ N',25,17,14,'#65f4cb')
 if(w>510)txt('רחובות לנהיגה בכחול בהיר',w-99,17,13,'#bdd7e7')
 if(w>450){let m=scale>2?25:100;line([[18,r-12],[18+m*scale,r-12]],'#fff',2);txt(m+' מ׳',18+m*scale/2,r-22,11)}}
 c.restore()
}
function resize(){let d=min(devicePixelRatio,1.25,1440/innerWidth);W=canvas.width=round(innerWidth*d);H=canvas.height=round(innerHeight*d);draw()}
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
 for(let {u,b,l,d,height} of walls)if(hypot(X-u,Z-b)<68&&points(u,b)[1]>1&&points(l,d)[1]>1)plane([[u,0,b],[l,0,d],[l,height,d],[u,height,b]],'#536677')
 for(let o of cars){let [l,d]=points(o.x,o.z);if(d<2||d>65||abs(l)>d||min(abs(o.x-x),abs(o.z-z))>7)continue
 c.save();c.translate(width/2,0);c.scale(-1,1);projectCar(c,meshes[o.type],-l,d,o.a-angle,sf,width/2,0,1.4,o.brake,160,width);c.restore()}
 c.restore()
}
function draw(){nav=network.route(loc,missions[max(0,mode)]);world();cockpit();if(W>H*1.15)rear();hud()}
traffic();onresize=resize;resize()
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
 let t=audio.currentTime,speed=abs(v),gas=keys.ArrowUp||keys.KeyW,brake=keys.ArrowDown||keys.KeyS||keys.Space
 const set=(p,val,tau=.08)=>p.setTargetAtTime(val,t,tau)
 set(fx.gain,mute?0:1,.012)
 let shift=gear<0?0:speed<7?0:speed<13?1:2
 if(shift!==oldShift&&running)hit(96,.16,.06)
 oldShift=shift
 let freq=28+speed*[12,6.7,4.65][shift]+(gas?8:0)+.65*sin(t*21)+.37*sin(t*36)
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
 set(skid.g,running&&speed>5&&(brake||abs(steer)*speed>3.8)?min(.14,speed*.008):0,.035)
 set(skid.f.frequency,1080+speed*54+70*sin(t*32))
}
$('sound').onclick=()=>{mute=!mute;updateSoundUI();if(!mute)engine();volume()}
$('music').onclick=()=>{silent=!silent;updateSoundUI();syncSong()}
function begin(){if($('menu').open||large||showroom.open||!meshes.some(Boolean))return;engine();running=started=true;syncSong();$('tip').style.display='none'}
function menu(title,message,kind){
 running=false;keys={};volume();paused=kind===0;won=kind===1
 $('heading').textContent=title;$('msg').innerHTML=message
 $('go').textContent=paused?'המשך':won?'המשימה הבאה':'נסה שוב'
 $('reset').hidden=!paused;$('free').textContent=mode<0?'חזרה למשימות':'נהיגה חופשית'
 $('menu').showModal()
}
function restart(n){
 $('menu').close();mode=n;goal=targets[max(n,0)];origin();v=steer=time=look=0;gear=1;keys={};large=false;started=running=false;notice=0
 traffic();$('tip').textContent=n<0?'↑  נהיגה חופשית':'↑  התחל בנסיעה ל'+titles[n];$('tip').style.display='';draw()
}
$('go').onclick=()=>{if(paused){$('menu').close();if(started)begin()}else restart(won?(mode+1)%3:mode)}
$('reset').onclick=()=>restart(mode)
$('free').onclick=()=>restart(mode<0?0:-1)
$('menu').oncancel=e=>{e.preventDefault();if(paused)$('go').click()}
$('pause').onclick=()=>{if(large)$('map').click();menu('הפסקה','הגע ליעד המסומן ועצור בשטח הירוק בלי להתנגש במכוניות.<br><br>חצים או WASD לנהיגה ולבלימה<br>R להחלפת כיוון בעמידה · רווח לבלם יד<br>H לצפירה · Q ו־E למבט לצדדים · M למפה מלאה<br>אפשר לגרור ולהגדיל את המפה. הרחובות הבהירים פתוחים לנהיגה.<br>Esc להשהיה או להמשך',0)}
$('map').onclick=()=>{large=!large;zoom=1;centerX=-70;centerZ=-46
 document.body.classList.toggle('explore',large);keys={};running=started&&!large;syncSong();volume();$('tip').style.visibility=large?'hidden':'';draw()}
function zoomBy(factor){
 zoom=clamp(zoom*factor,1,4)
 if(zoom===1){centerX=-70;centerZ=-46}
 hud()
}
$('plus').onclick=()=>zoomBy(1.35)
$('minus').onclick=()=>zoomBy(1/1.35)
$('closeMap').onclick=()=>$('map').click()
canvas.onwheel=e=>{if(large){e.preventDefault();zoomBy(e.deltaY<0?1.2:1/1.2)}}
let drag=null
canvas.onpointerdown=e=>{if(large){drag=[e.clientX,e.clientY,centerX,centerZ];canvas.setPointerCapture(e.pointerId)}}
canvas.onpointermove=e=>{
 if(!large||!drag)return
 let k=W/innerWidth/mapScale
 centerX=clamp(drag[2]-(e.clientX-drag[0])*k,-460,300)
 centerZ=clamp(drag[3]-(e.clientY-drag[1])*k,-440,350)
 hud()
}
canvas.onlostpointercapture=()=>drag=null
function reverse(){if(abs(v)<.6){gear*=-1;v=0;begin();hit(225,.13,.092,true)}}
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
function tick(dt){
 time+=dt
 let gas=keys.ArrowUp||keys.KeyW,brake=keys.ArrowDown||keys.KeyS||keys.Space,dir=Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA))
 v=gear*clamp(abs(v)+dt*(brake?-8:gas?4.1-.16*abs(v):-.64-.003*v*v),0,gear>0?21:5)
 let target=dir*min(.58,4.2/(abs(v)+.1))
 steer+=(target-steer)*(1-Math.exp(-dt*(dir?5:10)))
 look+=(((keys.KeyE?1:0)-(keys.KeyQ?1:0))*1.1-look)*(1-Math.exp(-dt*9))
 let angle=a+clamp(v*Math.tan(steer)/2.68,-1.22,1.22)*dt
 if(abs(v)>.1&&!dir&&abs(steer)<.08){
  let diff=wrap(loc.e.angle-angle)
  if(abs(diff)<.24)angle+=diff*min(1,dt*5)
 }
 let U=x+sin(angle)*v*dt,B=z-cos(angle)*v*dt
 let next=match(U,B,angle,loc.e,mode<0?null:missions[mode].next[loc.e.id])
 if(next.clear<.57){v=0;notice=time+1.3}
 else{x=U;z=B;a=angle;loc=next}
 driveAI(dt)
 let crash=cars.find(collision);if(crash){impact(crash);menu('התנגשת ברכב','הנסיעה הסתיימה אחרי '+round(time)+' שניות. נסה לשמור מרחק ולבלום לפני הצומת.',2);return}
 let near=mode>=0&&arrived()
 if(near&&abs(v)<.45){menu('הגעת ליעד!',titles[mode]+' · '+round(time)+' שניות ללא התנגשות.<br>היעד הבא הוא '+titles[(mode+1)%3],1);return}
 $('tip').style.display=near||time<notice?'flex':'none'
 if(near||time<notice)$('tip').textContent=near?'בלום עד עצירה':'חזור לכביש · R להילוך אחורי'
}
function frame(now){
 let dt=min(.225,(now-last)/1000);last=now
 if(running){while(dt>0&&running){tick(min(dt,.016));dt-=.016}draw();volume()}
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
const openingTip=$('tip').innerHTML
$('tip').textContent='טוען את הרכבים…'
Promise.allSettled(specs.map(async(_,i)=>{
 await loadMesh(i)
 if(!started&&meshes.filter(Boolean).length===1)$('tip').innerHTML=openingTip
 if(!running)draw()
 if(showroom.open)exhibit()
})).then(()=>{if(!meshes.some(Boolean))$('tip').textContent='טעינת הרכבים נכשלה · רענן את הדף'})
