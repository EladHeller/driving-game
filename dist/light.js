'use strict'
// One world-space lighting model for the windscreen and the mirror.
// Coordinates are metres, y up. The sun shines from the south-west.
const cityVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec2 tex;
layout(location=2) in vec3 normal;
layout(location=3) in vec3 color;
layout(location=4) in vec2 surface;
uniform vec3 camera;
uniform vec4 lens; // horizontal scale, vertical scale, horizon, mirror sign
uniform vec2 heading;
uniform vec2 shadowCenter;
uniform vec4 car;
layout(location=5) in vec4 treePose;
uniform bool vehicle,packedUV;
uniform float lampHeight;
uniform bool shadowPass;
out vec3 P,N,tint,body;
out vec2 uv;
flat out vec2 mat;
vec3 sunProjection(vec3 p){
 return vec3((p.xz + vec2(.51,-.78)*p.y-shadowCenter)/100.,-p.y/280.);
}
void main(){
 P=position; N=normal; uv=packedUV?tex/1024.:tex; mat=surface; tint=color; body=position;
 if(surface.x==12. || surface.x==13.){
   mat2 basis=mat2(treePose.zw,vec2(-treePose.w,treePose.z));
   P.y*=length(treePose.zw);
   P.xz=basis*P.xz+treePose.xy;
   N.xz=basis*N.xz/length(treePose.zw);
 }
 if(vehicle){
   mat=vec2(9,lampHeight); tint=vec3(1);uv/=1024.;
   mat2 rot=mat2(car.z,car.w,-car.w,car.z);
   P.xz=rot*position.xz+car.xy;
   N.xz=rot*normal.xz;
 }
 if(shadowPass){gl_Position=vec4(sunProjection(P),1);return;}
 vec3 r=P-camera;
 float d=dot(r.xz,vec2(heading.y,-heading.x));
 gl_Position=vec4(dot(r.xz,heading)*lens.x*lens.w,r.y*lens.y+d*lens.z,d*1.00025-.20,d);
}`
const shadowFragment = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray tiles;
in vec2 uv;
flat in vec2 mat;
void main(){
 if(mat.x==4. && texture(tiles,vec3(uv,mat.y)).a<.48)discard;
}`
const cityFragment = `#version 300 es
precision highp float;
precision highp sampler2DArray;
precision highp sampler2DShadow;
uniform sampler2DArray tiles;
uniform sampler2D grain,plan,paintwork,registration;
uniform sampler2DShadow sunMap;
uniform vec2 shadowCenter;
uniform vec3 camera;
uniform vec4 dimensions;
uniform bool police;
uniform float braking,clockTime,turnSignal;
in vec3 P,N,tint,body;
in vec2 uv;
flat in vec2 mat;
out vec4 result;
const vec3 sun=vec3(-.374,.733,.572);
float shadow(vec3 p){
 vec2 q=(p.xz+vec2(.51,-.78)*p.y-shadowCenter)*.005+.5;
 float b=.5-(p.y+.115)/560.;
 vec2 r=vec2(.00034,.00017);
 float s=texture(sunMap,vec3(q+r,b))+texture(sunMap,vec3(q-r,b))
        +texture(sunMap,vec3(q+vec2(r.y,-r.x),b))+texture(sunMap,vec3(q+vec2(-r.y,r.x),b));
 return mix(s*.25,1.,smoothstep(.38,.5,max(abs(q.x-.5),abs(q.y-.5))));
}
vec3 sky(vec3 ray){
 float altitude=max(.0,ray.y);
 float sunward=max(dot(ray,sun),0.);
 vec3 col=mix(vec3(1.,.91,.76),vec3(.26,.58,.87),smoothstep(-.14,.52,altitude));
 col=mix(col,vec3(.075,.32,.69),altitude*.57);
 vec2 cloudUV=ray.xz/(.08+altitude)*.145;
 float billows=texture(grain,cloudUV).g*.7+texture(grain,cloudUV*2.6).g*.3;
 col=mix(col,vec3(1.,.985,.945),smoothstep(.51,.72,billows)*smoothstep(.04,.21,altitude)*.9);
 // A distant, hazy skyline beyond the edge of the finite street extract.
 if(altitude<.18){
   float turn=atan(ray.z,ray.x)*.15915494+.5;
   for(int i=0;i<2;i++){
     float u=turn*(i==0?156.:95.);
     float seed=fract(sin(floor(u)*17.134)*736.12);
     float roof=.019+seed*seed*(i==0?.123:.064);
     float bank=1.-smoothstep(roof-.002,roof+.002,altitude);
     float light=step(.68,fract(u))*.08+.025*step(.6,fract(altitude*260.));
     vec3 tower=vec3(.53,.64,.74)+light+.082*seed;
     col=mix(col,tower,bank*(i==0?.46:.76));
   }
 }
 return col+vec3(1.,.8,.49)*(.14*pow(sunward,6.)+.68*pow(sunward,100.)+2.*pow(sunward,900.));
}
vec3 glazing(vec3 reflection){
 vec3 col=mix(vec3(.13,.22,.29),vec3(.77,.9,1.),smoothstep(-.32,.24,reflection.y));
 float angle=atan(reflection.z,reflection.x)*8.;
 float roof=texture(grain,vec2(floor(angle)*.092,.5)).r*.32-.09;
 float windows=step(.4,fract(angle*9.))*step(.55,fract(reflection.y*77.));
 return mix(col,vec3(.18,.31,.42)+.09*windows,.68*(1.-smoothstep(roof-.008,roof+.008,reflection.y)));
}
void main(){
 int kind=int(mat.x+.5);
 vec3 ray=normalize(P-camera);
 if(kind==10){result=vec4(sky(ray),1);return;}
 float dist=length(P-camera);
 vec3 n=normalize(N);
 float sh=dist<138.?shadow(P):1.;
 float diffuse=max(0.,dot(n,sun))*sh;
 vec3 base=tint;
 float ao=1.;
 float glint=0.;
 
 if(kind==1){
   // The plan contains street, paving and planting colours, plus baked contact shadows.
   vec4 m=texture(plan,P.xz/1024.+.5);
   vec3 tex=texture(grain,P.xz/7.).rgb;
   float fleck=texture(grain,P.xz/1.7).r-.5;
   base=m.rgb;ao=m.a;
   if(m.b>m.r){
     base+=.18*(tex.r-.5)+.25*fleck+.105*(tex.g-.5)+.055*(texture(grain,P.xz/38.).g-.5);
     glint=.092*pow(1.-abs(ray.y),5.)*sh;
   }else if(m.r>m.g){
     vec2 st=P.xz*vec2(2.,3.);
     st.x+=.5*mod(floor(st.y),2.);
     vec2 d=abs(fract(st)-.5);
     float joints=smoothstep(.46,.5,max(d.x,d.y));
     base+=.09*(tex.r-.5)-.105*joints*(1.-smoothstep(7.,27.,dist));
   }else base+=.24*(tex.g-.5);
 }else if(kind==2||kind==3){
   base*=texture(tiles,vec3(uv,mat.y)).rgb;
   ao=.69+.31*smoothstep(0.,4.,P.y);
   if(kind==3){
     vec3 reflected=reflect(ray,n);
     float fresnel=pow(1.-abs(dot(n,ray)),3.);
     vec3 towers=glazing(reflected);
     float cloud=texture(grain,reflected.xz*.45+vec2(.12,reflected.y)).g;
     towers+=smoothstep(.47,.78,cloud)*smoothstep(.04,.31,reflected.y)*.21;
     base=mix(base,towers,.23+.34*fresnel);
     base*=.83+.21*smoothstep(5.,60.,P.y);
     glint=pow(max(dot(sun,reflected),0.),65.)*.74;
     ao*=.78+.22*smoothstep(3.,45.,P.y);
   }else base+=.048*(texture(grain,P.xy*.6+P.zy*.2).r-.5);
 }else if(kind==4){
   vec4 leaves=texture(tiles,vec3(uv,mat.y));
   if(leaves.a<.4)discard;
   base*=leaves.rgb;
   diffuse=.64*sh;
   ao=.75+.25*(1.-uv.y);
 }else if(kind==5){
   base*=texture(tiles,vec3(uv,mat.y)).rgb;
   diffuse=.47*sh+.18;
 }else if(kind==6){
   base*=.86+.22*texture(grain,P.xz*.4).r;
 }else if(kind==7){
   result=vec4(base,.78);return;
 }else if(kind==8){
   vec2 v=abs(uv*2.-1.);
   result=vec4(.025,.037,.067,.8*(1.-smoothstep(.45,1.,max(v.x,v.y))));return;
 }else if(kind==9){
   base=texture(paintwork,uv).rgb;
   if(police){
    if(body.y>.56&&body.y<.84&&abs(body.x)>.78)base=vec3(.035,.18,.52);
    base+=vec3(.08,.14,.36)*smoothstep(.98,1.57,body.y)*max(0.,sin(clockTime*16.));
   }
   ao=.48+.52*smoothstep(.04,.62,body.y);
   vec3 reflected=reflect(ray,n);
   float spec=pow(1.-abs(dot(n,ray)),3.);
   base+=glazing(reflected)*(.068+.19*spec)*smoothstep(.27,.97,body.y);
   glint=.45*pow(max(0.,dot(reflected,sun)),85.)*sh;
   float ax=abs(body.x)/dimensions.x;
   if(abs(body.z)>dimensions.z*.395){
     bool back=body.z>0.;
     float dy=body.y-(back?dimensions.w:.47);
     if(abs(body.x)<.274&&abs(dy)<.073){
       base=texture(registration,vec2(.5+body.x*(back?1.:-1.)/.548,.5-dy/.146)).rgb;
       ao=1.;diffuse=.53;
     }else if(ax>.225&&ax<.436&&abs(body.y/dimensions.y-mat.y)<.038){
       float streak=abs(body.y/dimensions.y-mat.y-.15*(ax-.3));
       base=back?mix(vec3(.47,.012,.015),vec3(1.,.16,.06),1.-smoothstep(.005,.016,streak)):vec3(.95,.99,1.);
       glint=back?.024:.17;
       if(body.x*turnSignal>dimensions.x*.334){result=vec4(1.,.61,.015,1.);return;}
       if(back&&braking>.5){result=vec4(1.,.17,.036,1.);return;}
     }
   }
 }else if(kind==14){
   float pulse=step(0.,(base.r-base.b)*sin(clockTime*16.));
   result=vec4(base*(.58+1.18*pulse)+.25*pulse,1.);return;
 }else if(kind==12){
   vec2 bark=vec2((body.x+body.z)*2.4,body.y*.32);
   base*=.74+.38*texture(grain,bark).g+.22*texture(grain,bark*.39).r;
   float grooves=sin(38.*atan(body.z,body.x)+2.*sin(body.y*4.+body.x*17.));
   base*=.95+.09*grooves+.13*texture(grain,bark*3.).g;
   ao=.59+.41*smoothstep(0.,.63,P.y);
 }else if(kind==13){
   diffuse=(.29+.61*abs(dot(n,sun)))*sh;
   ao=.72+.28*smoothstep(2.7,6.6,body.y);
   base*=.81+.29*uv.x+.11*uv.y;
 }else if(kind==11){
   float t=mod(clockTime+mat.y,20.);
   float activeLamp=t<7.?2.:t<8.5?1.:0.;
   result=vec4(abs(uv.x-activeLamp)<.1?base:base*.16,1.);return;
 }
 vec3 col=base*ao*(vec3(.614,.694,.81)+vec3(.652,.549,.394)*diffuse)+glint*vec3(1.,.93,.8);
 float haze=1.-exp(-.0025*max(0.,dist-16.));
 col=mix(col,vec3(.795,.86,.918),haze);
 col=(col-.42)*1.055+.42;
 result=vec4(col,1.);
}`
