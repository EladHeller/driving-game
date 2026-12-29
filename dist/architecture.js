// Local art direction keyed by footprint, in the district's metre coordinates.
// Heights are visual estimates. The underlying map stays unchanged.
const landmarks={
 'גינדי הייטס 1':['mirror',104],'גינדי הייטס 2':['silver',104],
 'בית עוז':['grid',55],'בית עורק':['grid',55],'מגדל מכבי':['silver',91],
 'מגדל ששון חוגי':['azure',69],'בית איילון ביטוח':['mirror',69],
 'מגדל התאומים 1':['grid',70],'מגדל התאומים 2':['grid',70],
 'לאונרדו סיטי טאוור':['silver',171], 'מגדל ONE':['mirror',158],
 'מגדל אייקון':['azure',117], 'מגדל אקסצ\'יינג\' משרדים':['grid',198],
 'מגדל אקסצ\'יינג\' מגורים':['silver',206],
 'בית גיבור ספורט':['grid',29], 'מגדל רוגובין תדהר':['mirror',26],
 'מגדל ספיר':['azure',170], 'מגדל משה אביב':['silver',235],
 'מגדל יהלום':['grid',115], 'בית שאפ':['sapphire',70],
 'בית סילבר':['ribbon',62], 'בית אבגד':['stone',58],
 'מגדל הכיכר':['cream',28], 'מגדל אמות אטריום':['grid',158]
}
const frontages=[
 // Western edge of footprint, northern edge, finish, height, canopy.
 [-72,-138,'sand',16,'#a4463d'],[-70,-120,'cream',20,'#373839'],
 [-71,-102,'stone',17,'#d1b990'],[-70,-83,'sand',15,'#364043'],
 [-69,-64,'ribbon',17],[-68,-46,'cream',19,'#265ba3'],
 [-67,-24,'cream',18,'#264b86'],[-114,-111,'mirror',17,'#25665e'],
 [-107,-79,'sand',16,'#873639'],[-120,-63,'sand',17,'#862d29'],
 [-114,-34,'ribbon',17,'#32353c'],[-104,-12,'ribbon',17,'#544c43']
]
function architecture(ring,height,label,k){
 const west=min(...ring.map(p=>p[0])),north=min(...ring.map(p=>p[1]))
 const site=frontages.find(([x,z])=>abs(x-west)<1&&abs(z-north)<1)
 let [style,h,awning]=site?site.slice(2):landmarks[label]||[
  height>35?['silver','azure','grid','stone'][k%4]:
  ['cream','stone','ribbon','sand','mirror','cream','ribbon','stone','sand','cream'][k],height]
 return {style,height:h,awning,k,label,site}
}
// Bounded LRU. Never repaint frequently visible walls when rotating at a junction.
const textures=new Map()
function facadeTexture(style,cols,rows,k){
 const id=[style,cols,rows,k].join('/')
 if(textures.has(id)){const hit=textures.get(id);textures.delete(id);textures.set(id,hit);return hit}
 const store=style==='lobby'||style==='shop',glass=['azure','mirror','silver','grid','sapphire'].includes(style)
 const w=store?104:glass?18:64,h=store?110:glass?40:84
 const W=w*cols,H=h*rows
 let state=317+k*791+cols,random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const img=asset(W,H,g=>{
  function box(x,y,a,b,color){g.fillStyle=color;g.fillRect(x,y,a,b)}
  function wash(y,end,...colors){
   const v=g.createLinearGradient(0,y,0,end)
   colors.forEach((color,i)=>v.addColorStop(i/(colors.length-1),color))
   return v
  }
  if(store){
   box(0,0,W,H,wash(0,H,'#131e28','#61747a','#18272e','#364042'))
   for(let i=0;i<cols;i++){
    let x=w*i
    if(style==='shop'&&i===0&&k%3===0){
     box(x,23,w,87,'#8e918e')
     for(let y=24;y<109;y+=3)box(x,y,w,1,'#545758')
    }else{
     box(x,29,w,5,'#20252b')
     box(x+16,38,57,2,'#fce3a3')
     for(let j=0;j<12;j++)box(x+random()*88,63+random()*17,5+random()*11,24,random()<.5?'#e6d3b147':'#14243199')
     for(let j=0;j<3;j++){
      box(x+j*34,21,3,89,'#182733');box(x+j*34+3,21,1,89,'#c7ced0')
     }
     box(x+30,76,1.5,13,'#faf4da')
    }
    box(x,0,9,H,'#c2b9a9');box(x+9,0,6,H,'#14171669')
   }
   box(0,0,W,26,'#303537')
   box(0,25,W,20,wash(25,45,'#040b1299','#040b1200'))
   box(0,H-5,W,5,'#797976')
   return
  }
  const finish={sand:'#c5ad91',cream:'#eee8db',stone:'#c6bfaf',ribbon:'#ded7c9'}
  const tint={azure:'#5894c1',silver:'#86a5b7',grid:'#788ea4',mirror:'#668794',sapphire:'#147ab4'}
  box(0,0,W,H,glass?wash(0,H,'#b4cfdf',tint[style],'#183e55'):finish[style])
  if(!glass){
   for(let i=0;i<W*H/36;i++)box(random()*W,random()*H,random()*5,1.5,'#59493221')
   for(let y=0;y<H;y+=12)box(0,y,W,1,'#76624b1c')
  }
  for(let j=0;j<cols;j++){
   const x=j*w
   if(glass)box(x,0,w,H,random()<.5?'#05284816':'#e4ffff13')
   for(let r=0;r<rows;r++){
    const y=r*h
    if(glass){
     box(x,y,w,h,random()<.5?'#07284617':'#ecffff0e')
     box(x,y,1,h,'#18344d99')
     box(x+1,y,1,h,'#ffffff38')
     box(x,y,w,1,'#233747a6')
     if(random()<.18)box(x+2,y+2,w-4,random()*19+4,'#f4eada45')
     if(style==='grid'||style==='azure')box(x,y+30,w,8,'#1f365b85')
     if(style==='silver'||style==='grid')box(x,y,w,3,'#b0c2c9')
     if(style==='silver'&&j%4===0)box(x,y,3,h,'#d0d7d9')
     if(style==='sapphire'&&rows>=12&&r>=6&&r<=9&&r!==8&&k===0)
      box(x,y,w,h,wash(y,y+h,'#091626','#235586'))
     continue
    }
    let pad=style==='cream'?8:style==='stone'?12:1
    box(x,y,w,3,'#fff9e787')
    box(x,y+3,w,13,wash(y+3,y+16,'#4e413863','#55453700'))
    box(x+pad,y+18,w-2*pad,43,'#706b61')
    box(x+pad+2,y+20,w-2*pad-4,38,wash(y+20,y+58,'#1c2834','#6f8289','#364049'))
    for(let t=0;t<3;t++){
     let a=x+pad+2+t*(w-2*pad-4)/3
     if(random()<.52)box(a,y+20,(w-2*pad-4)/3,random()*34,'#e6dbc592')
     box(a,y+20,1.8,38,'#c5c0b5')
    }
    box(x+pad,y+59,w-2*pad,3,'#fff7e1')
    box(x+pad,y+62,w-2*pad,3,'#62503e57')
    if(style==='sand'){
     for(let t=0;t<8;t++)box(x+4+7*t,y+17,1,46,'#463a32ae')
     for(let t=0;t<3;t++)box(x,y+24+14*t,w,1.5,'#362d24af')
    }
    if(style!=='stone'&&random()<(style==='cream'?.65:.28)){
     box(x+6,y+58,24,20,'#463b3370');box(x+2,y+53,23,16,'#f3eedf')
     box(x+2,y+68,23,2,'#837967')
     for(let t=0;t<6;t++)box(x+5+t*2,y+56,1,10,'#77736b')
    }
   }
  }
  box(0,0,W,3,'#f2eee1')
  box(0,H*.66,W,H*.34,wash(H*.66,H,'#12203700','#16243742'))
 })
 if(textures.size>=240)textures.delete(textures.keys().next().value)
 textures.set(id,img)
 return img
}

// Approximate above-podium volumes inside the OSM ground footprints.
// Local x,z in metres. The northern and southern towers face opposite ways.
const towerProfiles={
 'בית גיבור ספורט':{top:150,style:'silver',outline:[
  [-323,74],[-311,40],[-280,51],[-293,89],[-298,96],[-305,99],[-313,96],[-318,89],[-318,77]]},
 'מגדל רוגובין תדהר':{top:141,style:'azure',outline:[
  [-286,-31],[-274,-60],[-269,-65],[-261,-67],[-253,-66],[-245,-61],[-241,-54],[-241,-47],[-253,-18]]}
}
// Schematic positions on the three sides of the junction shown by NTA.
// The underground station itself is centred near 32.08291, 34.80303.
const stationEntrances=[[56,319,'A'],[-18,350,'B'],[-29,320,'C']]
const squares=[[-57,85.3,'כיכר אצ״י',8.6],[-213.9,235.1,'כיכר שנטי',3.3],
 [-86.7,-162.5,'כיכר גדליהו רכטר',7],[216,219.2,'כיכר הגבורה',6.8]]

// Street-level observations are documented in docs/streets.md.
// Assign one finish to each footprint so corner buildings stay continuous.
const streets={
 'אבא הלל':['offices','grid','mirror','silver'],
 'אביגיל':['homes','cream','stone','cream'],
 'אהליהב':['trade','sand','ribbon','sand'],
 'ביאליק':['trade','sand','cream','ribbon'],
 'בצלאל':['trade','stone','ribbon','mirror'],
 "האחים בז'רנו":['homes','sand','cream','sand'],
 'הבונים':['trade','sand','ribbon','stone'],
 'החילזון':['offices','mirror','azure','grid'],
 'היוזמה':['garage','stone','ribbon','grid'],
 'היצירה':['shops','sand','ribbon','cream'],
 'הרי הגלעד':['homes','stone','cream','ribbon'],
 'הרקון':['shops','cream','ribbon','sand'],
 'התע"ש':['trade','ribbon','sand','ribbon'],
 "זאב ז'בוטינסקי":['offices','silver','stone','grid'],
 'זיסמן שלום':['offices','stone','mirror','silver'],
 'יהודית':['homes','cream','cream','stone'],
 'יצחק מודעי':['offices','ribbon','stone','grid'],
 'מנחם בגין':['offices','mirror','grid','silver'],
 'רות':['homes','cream','stone','cream'],
 'שוהם':['shops','sand','grid','stone'],
 'תובל':['shops','ribbon','cream','mirror']
}
const crossings=[
 {x:30,z:-278,span:17,paint:'#265645',caption:'רמת גן  •  עיר הגנים'},
 {x:-201,z:341,span:22,paint:'#687476',caption:'מתחם הבורסה  •  רמת גן'}
]
function frontage(ring,height,label,k){
 const design=architecture(ring,height,label,k)
 const mid=i=>(min(...ring.map(p=>p[i]))+max(...ring.map(p=>p[i])))/2
 const x=mid(0),z=mid(1)
 let street='',distance=52
 for(const e of physical){
  if(!streets[e.name]||abs(e.x-x)>distance+e.len+8||abs(e.z-z)>distance+e.len+8)continue
  const t=clamp((x-e.x)*e.dx+(z-e.z)*e.dz,0,e.len)
  const d=hypot(x-e.x-e.dx*t,z-e.z-e.dz*t)-e.r
  if(d<distance){distance=d;street=e.name}
 }
 const profile=streets[street]
 if(profile&&!design.site&&!label&&height>=8&&height<=35){
  design.style=profile[1+k%3]
  if(profile[0]==='shops')design.awning=['#28574b','#913c37','#343b41'][k%3]
 }
 return {...design,street,use:design.site?'shops':profile?.[0]}
}

// The three local sheets are independent. A failed decode keeps that
// material's procedural version, including in the software renderer.
const materials={}
function prepareSheet(name,img){
 const crop=(x,y,w,h)=>asset(w,h,g=>g.drawImage(img,x,y,w,h,0,0,w,h))
 if(name==='facades'){
  // Crop between storeys so repeating a panel never cuts a window.
  materials.old=crop(3,6,618,526)
  materials.home=crop(632,1,619,531)
  materials.glass=crop(3,673,619,470)
  materials.office=crop(632,645,620,485)
 }else if(name==='entrances'){
  materials.cafe=crop(1,2,1252,310)
  materials.service=crop(1,319,1252,307)
  materials.lobby=crop(1,633,1252,305)
  materials.porch=crop(1,959,1252,294)
 }else{
  materials.trees=[crop(0,0,627,529),crop(627,0,627,529),crop(0,537,627,706),crop(627,537,627,706)]
 }
}
function finishesFor(style,use,k){
 const glass=['azure','mirror','silver','grid','sapphire'].includes(style)
 const upper=glass?'glass':use==='homes'?'home':
  style==='stone'||use==='offices'||style==='cream'&&k%2?'office':'old'
 const ground=use==='homes'?'porch':use==='garage'?'service':
  use==='shops'?(k%3?'cafe':'service'):glass||use==='offices'?'lobby':'service'
 return [upper,ground]
}
const elevations=new Map()
function elevation(key,width,height,variant){
 const src=materials[key]
 if(!src)return
 const nx=max(1,round(width/(key==='glass'?11:15)))
 const floors=3
 const ny=height>4.3?max(1,round(height/(3.55*floors))):1
 const id=[key,nx,ny,variant].join(':')
 if(elevations.has(id)){
  const cached=elevations.get(id)
  elevations.delete(id);elevations.set(id,cached)
  return cached
 }
 const w=min(896,nx*src.width),h=min(1152,ny*src.height)
 const panel=asset(w,h,g=>{
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const a=round(i*w/nx),b=round(j*h/ny),dw=round((i+1)*w/nx)-a,dh=round((j+1)*h/ny)-b
   g.save();g.translate(a,b)
   if((i+variant)%2){g.translate(dw,0);g.scale(-1,1)}
   g.drawImage(src,0,0,dw,dh);g.restore()
  }
  g.fillStyle=['#19293b14','#6340050b','#10253824'][variant%3];g.fillRect(0,0,w,h)
  const shade=g.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,'#14243a00');shade.addColorStop(1,'#13243a40')
  g.fillStyle=shade;g.fillRect(0,0,w,h)
 })
 if(elevations.size>=36)elevations.delete(elevations.keys().next().value)
 elevations.set(id,panel)
 return panel
}
