'use strict'
const $=x=>document.getElementById(x),canvas=$('view'),c=canvas.getContext('2d',{alpha:false}),{sin,cos,abs,min,max,PI,hypot,round,floor}=Math,T=PI*2,clamp=(n,a,b)=>max(a,min(b,n)),snap=n=>round(n/100)*100
let seed=117,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[floor(rnd()*a.length)]
let W,H,F,Y,X,Z,S,C,eye=1.38,queue=[],time=0,x=2.35,z=72,a=0,v=0,steer=0,keys={},running=false,large=false,gear=1,mode=0,look=0
const streets=['אבא הלל','היצירה','תובל','ז׳בוטינסקי','הירקון','הילל סילבר','החשמונאים'],avenues=['דרך בגין','החרושת','הבונים','דרך מנחם בגין','אבא הלל','בצלאל','המעיין']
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
const towers=Array.from({length:10},(_,i)=>asset(768,1536,g=>{
 let tone=['#447594','#739ba9','#325672','#75909e','#48687a'][i%5],G=g.createLinearGradient(0,0,0,1536);G.addColorStop(0,'#c6e4ef');G.addColorStop(.54,tone);G.addColorStop(1,'#172e41');g.fillStyle=G;g.fillRect(0,0,768,1536)
 for(let j=0;j<12;j++){
 let X=j*68,H=660+300*Math.sin(i+j*.66)+((j*13)%8)*40
 g.fillStyle='#18324942';g.fillRect(X,H,68,1536-H)
 for(let y=H;y<1536;y+=18){g.fillStyle='#bdddeb30';g.fillRect(X+1,y,66,4)}
 }
 let sky=g.createLinearGradient(0,600,768,1050)
 ;['#a0d7fe04','#ffffff41','#b7dded08','#11446130','#fff4','#c6eeff03'].forEach((s,k)=>sky.addColorStop(k/5,s))
 g.fillStyle=sky;g.fillRect(0,0,768,1536)
 for(let j=0;j<17;j++){g.fillStyle='#14273735';g.fillRect(j*48,600+rnd()*850,48,1000)}
 for(let y=0;y<1536;y+=64){for(let x=0;x<768;x+=32){g.fillStyle=pick(['#fff2','#0001','#fff1','#11253733','#fff0','#12263044']);g.fillRect(x,y,32,64);g.fillStyle=i%3?'#132e4266':'#dedfda';g.fillRect(x,y,i%3?2:5,64);if(rnd()<.15){g.fillStyle='#e7e5ce66';g.fillRect(x+3,y+3,27,12+rnd()*30)}}
 g.fillStyle='#17293799';g.fillRect(0,y,768,6);g.fillStyle=i%2?'#d8d6c9':'#b9dbea99';g.fillRect(0,y,768,i%2?12:2)}
 for(let j=0;j<=768;j+=i%2?192:128){
 let f=g.createLinearGradient(j-7,0,j+10,0)
 f.addColorStop(0,'#1426359c');f.addColorStop(.4,'#253e4c');f.addColorStop(.45,i%2?'#f6efe2':'#a8c8d6');f.addColorStop(1,'#637482')
 g.fillStyle=f;g.fillRect(j-7,0,17,1536)
 }
}))
const shops=['קפה הבורסה','DIAMOND','בנק העיר','BAKERY','בית אבגד','TOWER  21','מגדל משה אביב','היצירה','STUDIO','מאפיית הבורסה'].map((t,i)=>asset(1024,192,g=>{
g.fillStyle='#172833';g.fillRect(0,0,1024,192)
for(let x=0;x<1024;x+=48){g.fillStyle=pick(['#385665','#536269','#253645']);g.fillRect(x,61,44,129);g.fillStyle='#ffe3ae';g.fillRect(x+5,72,29,3);g.fillStyle='#f3ead425';g.fillRect(x,140,44,45)}
g.fillStyle=['#005d5e','#233952','#9e4534','#262c35'][i%4];g.fillRect(0,0,1024,61);g.fillStyle='white';g.textAlign='center';g.font='bold 40px Arial';g.fillText(t,512,46);for(let j=0;j<1024;j+=256){g.fillStyle='#d4cfc0';g.fillRect(j,0,14,192)}
}))
function wall(x1,z1,x2,z2,lo,hi,img,dark=0){
 let [u,d]=local(x1,z1),[u2,d2]=local(x2,z2)
 if(max(d,d2)<.45)return
 let l=d<.45?(.45-d)/(d2-d):0,r=d2<.45?(.45-d)/(d2-d):1
 let screen=t=>W/2+F*(u+(u2-u)*t)/(d+(d2-d)*t),A=screen(l),B=screen(r)
 if(max(A,B)<0||min(A,B)>W||abs(A-B)<.3)return
 if(A>B)return wall(x2,z2,x1,z1,lo,hi,img,dark)
 let inv=p=>(F*u-(p-W/2)*d)/((p-W/2)*(d2-d)-F*(u2-u))
 A=max(A,0);B=min(B,W)
 let n=abs(d-d2)<.01?1:Math.ceil((B-A)/(running?7:4)),h=img.height
 for(let i=0;i<n;i++){let L=A+(B-A)*i/n,R=A+(B-A)*(i+1)/n,t=inv(L),k=inv(R);if(R<0||L>W)continue
 let scale=F/(d+(d2-d)*(t+k)/2)
 let top=Y+(eye-hi)*scale,dy=(hi-lo)*scale+1,cut=max(0,-top/dy),end=min(1,(H-top)/dy)
 if(end>cut)c.drawImage(img,t*img.width,h*cut,(k-t)*img.width,h*(end-cut),L,top+cut*dy,R-L+.8,dy*(end-cut))}
 if(dark)face([[x1,lo,z1],[x2,lo,z2],[x2,hi,z2],[x1,hi,z1]],'#09243940')
}
const trees=Array.from({length:5},()=>asset(320,410,g=>{
g.strokeStyle='#584737';g.lineWidth=14;g.beginPath();g.moveTo(160,410);g.lineTo(157,131);g.stroke()
for(let i=0;i<42;i++){let a=rnd()*T,r=rnd()*118,h=161+sin(a)*r*.8,u=160+cos(a)*r
g.strokeStyle='#504737';g.lineWidth=4;g.beginPath();g.moveTo(160,288);g.lineTo(u,h);g.stroke()
for(let j=0;j<95;j++){let b=rnd()*T,d=rnd()*43;g.fillStyle=['#254734','#365533','#578039','#7f9d43','#afbf54'][clamp(floor(1.9+(174-h-sin(b)*d)/60+rnd()*1.6-.8),0,4)];g.beginPath();g.arc(u+cos(b)*d,h+sin(b)*d,3+rnd()*8,0,T);g.fill()}
}}))
const blocks=[],props=[],cars=[]
for(let i=-4;i<=3;i++)for(let j=-4;j<=3;j++){
 let u=i*100,b=j*100
 for(let dx of [13,53])for(let dz of [13,53]){
 let h=pick([19,25,32,46,64,85,106]),k=floor(rnd()*10)
 blocks.push([u+dx,b+dz,h,k,u+dx==113&&b+dz==-187?6:floor(rnd()*10)])}
 for(let t=15;t<90;t+=12)for(let e of [8,92]){props.push([u+e,b+t,pick(trees)],[u+t,b+e,pick(trees)])}
}
function building(u,b,h,k,m){
 let side=(x1,z1,x2,z2,dark)=>{wall(x1,z1,x2,z2,5,h,towers[k],dark);wall(x1,z1,x2,z2,0,5,shops[m],dark)
 let dx=Math.sign(z2-z1)*(X<x1?-1:1),dz=Math.sign(x2-x1)*(Z<z1?-1:1)
 if(hypot(X-u-17,Z-b-17)<85){
 let lip=(y,t,depth,col)=>face([[x1+dx*depth,y,z1+dz*depth],[x2+dx*depth,y,z2+dz*depth],[x2+dx*depth,y+t,z2+dz*depth],[x1+dx*depth,y+t,z1+dz*depth]],col)
 lip(4.89,.29,.7,'#283644');lip(5.18,.1,.7,'#e4e2d7');lip(3.31,.14,.32,'#102232')
 for(let i=0;i<5;i++){
 let U=x1+(x2-x1)*i/4,B=z1+(z2-z1)*i/4
 face([[U+dx*.36,0,B+dz*.36],[U+dx*.36+.39*abs(dz),0,B+dz*.36+.39*abs(dx)],[U+dx*.36+.39*abs(dz),4.9,B+dz*.36+.39*abs(dx)],[U+dx*.36,4.9,B+dz*.36]],'#c6c2b5')
 }
 }}
 if(X<u)side(u,b,u,b+34,true);if(X>u+34)side(u+34,b,u+34,b+34,true)
 if(Z<b)side(u,b,u+34,b);if(Z>b+34)side(u,b+34,u+34,b+34)
}
function world(){
 X=x-.31*cos(a);Z=z-.31*sin(a);S=sin(a+look);C=cos(a+look);F=min(W*.65,H*1.09);Y=H*.445+min(1,v/12)*H*.008
 rect(0,0,W,Y+3,grad(0,Y,'#67b3e3','#c1e0ee','#ffefd8'))
 rect(0,Y,W,H,grad(Y,H*.74,'#9a9c99','#626669','#494d51'))
 queue=[]
 for(let i=-4;i<=3;i++)for(let j=-4;j<=3;j++){
 let u=i*100,b=j*100,[l,d]=local(u+50,b+50)
 if(d< -74||d>170||abs(l)>max(d,0)*W/F*.5+110)continue
 ground(u+5.5,b+5.5,89,89,'#b9b5a9');ground(u+6,b+6,88,88,'#d7cfc2')
 if(d<105)for(let t=6;t<94;t+=2){let col=t%4==2?'#b24138':'#eee9de'
 for(let e of [5.5,94]){ground(u+e,b+t,.5,2,col);ground(u+t,b+e,2,.5,col)}}
 for(let t=12;t<89;t+=7){ground(u-.075,b+t,.15,3.6,'#f2eddd');ground(u+t,b-.075,3.6,.15,'#f2eddd')}
 for(let e of [-5,5]){ground(u+e,b+10,.11,80,'#ffce59');ground(u+10,b+e,80,.11,'#ffce59')}
 for(let t=-4.8;t<5;t+=.95)for(let e of [-9,6]){ground(u+t,b+e,.52,3,'#eeeade');ground(u+e,b+t,3,.52,'#eeeade')}
 for(let t of [1,-1]){
 ground(u+t*2.5-2.4,b+t*10,4.8,.32,'#fff');ground(u+t*10,b-t*2.5-2.4,.32,4.8,'#fff')}
 for(let e of [7,93])for(let t of [21,51,81]){
 let U=u+e,B=b+t;add(U,B,5,()=>lamp(U,B,e==7?-1:1))}
 face([[u+6,0,b+6],[u-3,0,b+15],[u-3,0,b+98],[u+6,0,b+92]],'#11263a38')
 signals(u,b)
 }
 for(let p of blocks){let [u,b]=p,du=max(u-X,0,X-u-34),db=max(b-Z,0,Z-b-34)
 add(u+17,b+17,25,()=>building(...p),hypot(du,db)+3)}
 for(let [u,b,img] of props){if(abs(u-X)>106||abs(b-Z)>106)continue;let [p,q,d]=proj(u,0,b);if(d<1||d>105||p< -4*F/d||p>W+4*F/d)continue
 let s=F/d;add(u,b,4,()=>{c.drawImage(img,p-3*s,q-7.8*s,6*s,7.8*s)})}
 for(let car of cars)add(car.x,car.z,3,()=>vehicle(car))
 marker()
 queue.sort((a,b)=>b[0]-a[0]);for(let [,fn] of queue)fn()
}
function add(u,b,r,fn,dist){let [l,d]=local(u,b);if(d> -r&&d<175&&abs(l)<(d+r)*W/(2*F)+r)queue.push([dist??hypot(l,d),fn])}
function lamp(u,b,k){let [p,q,d]=proj(u,0,b),[l,h,e]=proj(u+k*3,8,b);if(min(d,e)<.6)return
 let s=F/d;line([[p,q],[p,q-7.6*s],[l,h]],'#454d52',max(.7,.13*s));rect(l-.46*s,h,.92*s,.15*s,'#243441')}
function phase(horizontal){let t=(time+(horizontal?10:0))%20;return t<7?2:t<8.5?1:0}
function signals(u,b){
 for(let k=0;k<4;k++){
 let A=k*PI/2,l=cos(A),m=sin(A),U=u+6.1*l-6*m,B=b+6.1*m+6*l
 if(S*m+C*l<.15)continue
 add(U,B,6,()=>{
 let [p,q,d]=proj(U,0,B),[L,h,e]=proj(U-3.7*l,5.6,B)
 if(min(d,e)<1)return
 let s=F/e;line([[p,q],[p,q-5.6*F/d],[L,h]],'#343f46',max(1,.12*s))
 rect(L-.35*s,h-.2*s,.7*s,1.7*s,'#152025',s*.1)
 for(let i=0;i<3;i++)circle(L,h+(.14+i*.51)*s,.205*s,i==phase(k%2)?['#ff3825','#ffcc23','#23ffad'][i]:'#364047')
 })
 }
}
function vehicle(o){
 let [l,d]=local(o.x,o.z),model=meshes[o.type]||meshes.find(Boolean)
 if(!model||d<.15||abs(l)>d*W/(2*F)+3)return
 let angle=o.a-a-look,ex=model.width*.46,ez=model.length*.48
 let p=cos(o.a),q=sin(o.a)
 for(let i=0;i<3;i++){
 let j=1.12-i*.105
 face(Array.from({length:16},(_,k)=>{
  let u=ex*j*Math.sign(cos(k*T/16))*abs(cos(k*T/16))**.45,b=ez*j*Math.sign(sin(k*T/16))*abs(sin(k*T/16))**.45
  return [o.x+p*u-q*b,0,o.z+q*u+p*b]
 }),['#10182730','#08101c66','#060b13a0'][i])
 }
 projectCar(c,model,l,d,angle,F,W/2,Y,eye,o.brake,640,W)
}
function traffic(){
 cars.length=0
 for(let i=-3;i<=3;i++)for(let k=0;k<4;k++)for(let j=-2;j<=2;j++){
 let A=k*PI/2,l=cos(A),m=sin(A),p=j*118+pick([25,48,79])
 if(i===0&&k===0)p=j*118+54
 if(i===0&&k===2)p=j*118-48
 cars.push({type:i===0&&j===0&&k===0?0:i===0&&j===0&&k===2?1:floor(rnd()*6),x:(i*100+2.4)*l-p*m,z:(i*100+2.4)*m+p*l,a:A,v:6,h:k%2,})
 }
}
function driveAI(dt){
 for(let o of cars){
 let l=cos(o.a),m=sin(o.a),p=o.z*l-o.x*m,gap=p-floor((p+10)/100)*100-12
 let limit=phase(o.h)!=2&&gap>=-1?Math.sqrt(8*max(0,gap)):10
 function avoid(u,b){let L=(u-o.x)*m-(b-o.z)*l;if(L>0&&L<28&&abs((u-o.x)*l+(b-o.z)*m)<2.15)limit=min(limit,Math.sqrt(max(0,L-6)*9))}
 avoid(x,z);for(let t of cars)if(t!==o&&t.a===o.a)avoid(t.x,t.z)
 o.brake=limit<o.v||limit<.5;o.v=min(limit,o.v+dt*2.6)
 let step=p< -350?-700:o.v*dt;o.x+=step*m;o.z-=step*l
 }
}
let goal=[102.4,-165],titles=['מגדל משה אביב','בית אבגד','תחנת סבידור מרכז'],targets=[goal,[-197.6,-65],[202.4,145]]
function marker(){
 if(mode<0)return
 let [u,b]=goal
 ground(u-2,b-6,4,12,'#16ffbc77')
 add(u,b,3,()=>{let [p,q,d]=proj(u,3,b);if(d<2)return;let r=min(33,F/d);circle(p,q,r,'#0f403e');txt('⚑',p,q,r*1.4,'#71ffce')})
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
function route(){
 let U=snap(x),B=snap(z),[gx,gz]=goal,G=snap(gx),path=[[x,z]]
 let vertical=abs(x-U)<abs(z-B)
 if(abs(x-U)<6&&abs(z-B)<6)vertical=abs(cos(a))>abs(sin(a))
 if(vertical&&U!==G){let b=(cos(a)>0?Math.floor((z+6)/100):Math.ceil((z-6)/100))*100
 B=clamp(b,-300,300);path.push([x,B])}
 if(!vertical||U!==G)path.push([gx,B])
 path.push([gx,gz]);return path
}
function hud(){
 let path=route(),len=0
 for(let i=1;i<path.length;i++)len+=hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
 let [u,b]=path[1],dist=hypot(u-x,b-z),[g,h]=path[2]||path[1],angle=Math.atan2(g-u,b-h)-a
 let back=(u-x)*sin(a)-(b-z)*cos(a)<-6,end=path.length==2
 $('turn').textContent=mode<0?'◇':back?'↶':end?'⚑':cos(angle)>.75?'↑':sin(angle)>0?'↱':'↰'
 $('distance').textContent=mode<0?'נהיגה חופשית':back?'פניית פרסה':dist<9?end?'עצור ביעד':'פנה כעת':round(dist)+' מ׳'
 $('road').textContent=mode<0?'מתחם הבורסה':end?titles[mode]:abs(g-u)>abs(h-b)?streets[clamp(round(b/100)+3,0,6)]:avenues[clamp(round(u/100)+3,0,6)]
 let w=large?min(W*.91,H*.78):min(W*.225,H*.32,300),r=large?w:w*.73,P=large?(W-w)/2:W*.02,Q=large?(H-r)/2:H-r-H*.032
 if(large)rect(0,0,W,H,'#06121aa1')
 c.save();c.translate(P,Q);rect(0,0,w,r,'#172633',17);c.clip()
 let scale=large?w/720:w/234
 c.save();c.translate(w*.5,large?r/2:r*.61);c.scale(scale,scale)
 if(!large){c.rotate(-a);c.translate(-x,-z)}
 for(let i=-4;i<=4;i++){
 let t=i*100;rect(t-8,-410,16,820,'#435568');rect(-410,t-8,820,16,'#435568')
 for(let j=-4;j<=4;j++)rect(t+16,j*100+16,68,68,'#223746',7)}
 if(mode>=0){c.lineJoin='round';line(path,'#66fbd1',6/scale);circle(...goal,9/scale,'white');circle(...goal,6/scale,'#09b086')}
 c.translate(x,z);c.rotate(a);c.scale(1/scale,1/scale)
 poly([[0,-15],[-11,11],[0,7],[11,11]],'#fff');poly([[0,-10],[-7,8],[0,4],[7,8]],'#298cf6');c.restore()
 rect(0,r-31,w,31,'#0c1824ed');txt(mode<0?'רמת גן':titles[mode]+'  ·  '+round(len)+' מ׳',w*.5,r-15,min(15,w/13))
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
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
 let u=i*100,b=j*100
 if(abs(u-X)>170||abs(b-Z)>170)continue
 for(let k of [6,94]){
 if((X-u-k)*(k-50)>0)plane([[u+k,0,b+6],[u+k,0,b+94],[u+k,24,b+94],[u+k,24,b+6]],'#46596a')
 if((Z-b-k)*(k-50)>0)plane([[u+6,0,b+k],[u+94,0,b+k],[u+94,24,b+k],[u+6,24,b+k]],'#79848b')}
 for(let t=11;t<90;t+=9){plane([[u,0,b+t],[u+.14,0,b+t],[u+.14,0,b+t+4],[u,0,b+t+4]],'white');plane([[u+t,0,b],[u+t+4,0,b],[u+t+4,0,b+.14],[u+t,0,b+.14]],'white')}
 }
 for(let o of cars){let [l,d]=points(o.x,o.z);if(d<2||d>65||abs(l)>d||min(abs(o.x-x),abs(o.z-z))>7)continue
 c.save();c.translate(width/2,0);c.scale(-1,1);projectCar(c,meshes[o.type],-l,d,o.a-angle,sf,width/2,0,1.4,o.brake,160,width);c.restore()}
 c.restore()
}
function draw(){world();cockpit();if(W>H*1.15)rear();hud()}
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
 $('menu').close();mode=n;goal=targets[max(n,0)];x=2.35;z=72;a=v=steer=time=look=0;gear=1;keys={};large=false;started=running=false;notice=0
 traffic();$('tip').textContent=n<0?'↑  נהיגה חופשית':'↑  התחל בנסיעה ל'+titles[n];$('tip').style.display='';draw()
}
$('go').onclick=()=>{if(paused){$('menu').close();if(started)begin()}else restart(won?(mode+1)%3:mode)}
$('reset').onclick=()=>restart(mode)
$('free').onclick=()=>restart(mode<0?0:-1)
$('menu').oncancel=e=>{e.preventDefault();if(paused)$('go').click()}
$('pause').onclick=()=>{if(large)$('map').click();menu('הפסקה','הגע ליעד המסומן ועצור בשטח הירוק בלי להתנגש במכוניות.<br><br>חצים או WASD לנהיגה ולבלימה<br>R להחלפת כיוון בעמידה · רווח לבלם יד<br>H לצפירה · Q ו־E למבט לצדדים · M למפה מלאה<br>Esc להשהיה או להמשך',0)}
$('map').onclick=()=>{large=!large;keys={};running=started&&!large;syncSong();volume();$('tip').style.visibility=large?'hidden':'';draw()}
canvas.onclick=()=>{if(large)$('map').click()}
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
 if(abs(v)>.1&&!dir&&abs(steer)<.08&&abs(angle-round(angle/(PI/2))*PI/2)<.14)angle+=(round(angle/(PI/2))*PI/2-angle)*min(1,dt*4)
 let U=x+sin(angle)*v*dt,B=z-cos(angle)*v*dt
 if(max(abs(U),abs(B))>336||min(abs(U-snap(U)),abs(B-snap(B)))>5.25){v=0;notice=time+1.3}
 else{x=U;z=B;a=angle}
 driveAI(dt)
 let crash=cars.find(collision);if(crash){impact(crash);menu('התנגשת ברכב','הנסיעה הסתיימה אחרי '+round(time)+' שניות. נסה לשמור מרחק ולבלום לפני הצומת.',2);return}
 let near=mode>=0&&abs(x-goal[0])<2.7&&abs(z-goal[1])<6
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
