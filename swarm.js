'use strict';
/* Guardian swarm: ~24,000 small 3D agents that fly, form a guardian, and meet an attacking swarm. No libraries. */
const SW=(()=>{
const cv=document.getElementById('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
if(!gl)return{ok:false,state(){},frame(){}};
const F16=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
const small=innerWidth<800,PW=256,PH=small?48:96,N=PW*PH,AN=small?1800:4200,NS=395,L=10;
const COM=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
#define PI 3.14159265
float h(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float s5(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
uniform float T;uniform vec4 cam;/*yaw,pitch,aspect,dist*/uniform vec4 xa,xb,xg;uniform float dv;uniform vec4 ptr;/*offset x,y,scale,yaw*/
vec3 warp(int l,vec3 p,float t){
 if(l==1){float a=.2967;vec2 c=vec2(.0533,-.05);vec2 q=p.xy-c;vec2 b=vec2(cos(a)*q.x-sin(-a)*-q.y*0.+sin(a)*0.,0.);b=vec2(cos(a)*q.x+sin(a)*q.y,-sin(a)*q.x+cos(a)*q.y);float tl=clamp((.25-b.x)/.95,0.,1.);p.z+=.17*tl*tl*sin(b.x*3.4+t*1.7);float fin=smoothstep(.08,.30,abs(b.y))*smoothstep(-.25,.05,b.x);p.z+=.20*fin*sin(t*1.7+.9);}
 else if(l==0){float r=length(p.xy-vec2(.178,0.));p.z+=.010*sin(r*22.-t*2.4);}
 else if(l==2){vec2 c=vec2(.21,.05);vec2 d=p.xy-c;float r=length(d);float f=smoothstep(.12,.24,r)*smoothstep(.7,.3,r);p.xy-=d*f*(.13+.07*sin(t*1.1));p.z+=f*.06*sin(t*1.1+r*4.);}
 else if(l==3){p.z+=.045*sin(p.x*4.+t*1.1+p.y*2.);}
 else if(l==4){float s=smoothstep(-.2,.6,sin(t*.55))*.10+.035;p.x+=sign(p.x)*s;}
 else if(l==9){p.y+=.012*sin(p.x*7.-t*1.4);p.x*=cam.z*.44;}
 else if(l==5){p.z+=.012*sin(t*1.3)*smoothstep(-.2,.2,p.y);}
 return p;}
vec3 place(vec3 p,vec4 x){float c=cos(x.w),s=sin(x.w);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)*x.z;return p+vec3(x.xy,0.);}
vec4 proj(vec3 p){float c=cos(cam.y),s=sin(cam.y);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);float w=(cam.w-p.z)/cam.w;return vec4(p.x*2./cam.z,p.y*2.,-p.z*.22*w,w);}
vec3 dart(int v,vec3 p,vec3 q,float sz,out vec3 n){vec3 f=normalize(q-p+vec3(1e-5,2e-5,0.));vec3 r=normalize(cross(f,vec3(.12,1.,.2)));vec3 u=cross(r,f);vec3 a=f*1.5,b=-f*.8+r*.62+u*.26,c=-f*.45,d=-f*.8-r*.62+u*.26;bool lft=v<3;n=normalize(lft?cross(b-a,c-a):cross(c-a,d-a));int k=v%3;vec3 o=k==0?a:(lft?(k==1?b:c):(k==1?c:d));return p+o*sz;}
`;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o)+'\n'+s.slice(0,60));return o};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k)}return{p,u}};
const Q=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
/* defenders */
const P_DEF=prog(COM+`uniform sampler2DArray F;uniform vec4 st;/*a,b,e,free*/uniform vec4 ln;/*landed a,b*/out vec3 col;
vec4 at(int i,int l){return texelFetch(F,ivec3(i%${PW},i/${PW},l),0);}
vec3 P(int i,float t,float de,out float lum){float r=h(float(i)),r2=h(float(i)+.37),r3=h(float(i)+.71);vec4 a=at(i,int(st.x)),b=at(i,int(st.y));float dl=.42*ns(a.xy*2.2+7.)+.13*r;float e=s5((st.z+de)*1.56-dl);lum=mix(a.w,b.w,e);
 vec3 p=mix(place(warp(int(st.x),a.xyz,t),xa),place(warp(int(st.y),b.xyz,t),xb),e);float k=sin(PI*e);
 vec3 w=vec3(sin(p.y*3.1+t*.6)+sin(p.z*4.+t*.4),cos(p.x*2.7-t*.5)+sin(p.z*3.),sin(p.x*3.3+p.y*2.+t*.5)*1.3);p+=k*w*(.13+.10*r2);
 p+=vec3(sin(t*(1.+r)+r2*40.),cos(t*(1.1+r3)+r*50.),sin(t*.9+r3*60.))*.0045;
 if(r<st.w){float gr=floor(r3*9.);float s=t*(.40+.05*gr)+gr*2.1+r2*.9;float R=.10+.05*gr*.5;p+=R*vec3(sin(s)+.4*sin(s*2.3+gr),.55*cos(s*.83+gr*3.),1.2*sin(s*.7+gr*7.))+.05*vec3(h(r2*77.)-.5,h(r2*33.)-.5,h(r2*55.)-.5)*(1.+sin(s));}
 {vec2 d=p.xy-ptr.xy;float m=ptr.z*exp(-dot(d,d)*34.);p.xy+=normalize(d+1e-4)*m*.085;p.z+=m*.14;}
 return p;}
void main(){int i=gl_InstanceID;float l,l2;vec3 p=P(i,T,0.,l),q=P(i,T+.035,.006,l2),n;float r=h(float(i)+.11);{vec3 d=q-p;float th=6.5*ns(p.xy*2.6+vec2(T*.05,3.))+3.*ns(p.xy*6.-T*.07)+(r-.5)*.9;vec3 c=vec3(cos(th),sin(th),.35*sin(th*1.7));q=p+mix(c*.01,d,smoothstep(.004,.016,length(d)));}float fr=step(h(float(i)),st.w);float sz=(.0033+.0034*r)*mix(1.,1.25,fr)*dv*mix(1.25,1.,smoothstep(.0,.6,l));{vec4 a=at(i,int(st.x)),b=at(i,int(st.y));float la=ln.x*(int(st.x)==4?step(a.x,0.):1.),lb=ln.y*(int(st.y)==4?step(b.x,0.):1.);float k=max(la,lb)*(1.-fr);float keep=step(h(float(i)+.53),.05);sz*=1.-k*mix(1.,.15,keep);}vec3 v=dart(gl_VertexID,p,q,sz,n);gl_Position=proj(v);
 float g=abs(dot(n,normalize(vec3(-.45,.75,.5))));float br=mix(l,.75,fr);col=mix(vec3(.050,.13,.36),vec3(.30,.53,1.),smoothstep(.0,.55,br*(.45+g)));col=mix(col,vec3(.90,.95,1.),smoothstep(.35,1.05,br*(.35+g*1.05)));{float og=mix(float(int(st.x)==9&&at(i,9).x<-.72),float(int(st.y)==9&&at(i,9).x<-.72),smoothstep(.3,.8,st.z));col=mix(col,vec3(1.,.42,.14)*(.25+br*.8),og);}col*=.20+.66*g;float fog=clamp(1.15+p.z*.9,.15,1.15);col*=fog;}`,
`#version 300 es
precision highp float;in vec3 col;out vec4 o;void main(){o=vec4(col,1);}`);
/* attackers */
const P_ATT=prog(COM+`uniform sampler2DArray F;uniform vec4 at_;/*amount,mode,fallen,layer*/out vec4 col;vec3 vic(float m){float a=h(m*7.7+13.),b=h(m*3.1+2.);return vec3(floor(5.+a*17.),floor(2.+b*5.),0.);}vec3 slab(float j){float c=mod(j,27.),r=floor(j/27.);return vec3((c-13.)*.135,-.40,1.0-r*.27);}
vec3 A(int i,float t,out float dead){float r=h(float(i)+3.3),r2=h(float(i)+5.7),r3=h(float(i)+9.1),r4=h(float(i)+1.9);float cy=t*(.085+.05*r)+r2;float u=fract(cy),c=floor(cy);float g=floor(r3*7.);float gg=h(g+c*0.+2.);
 vec3 O=vec3(2.5+.5*r4,(h(g*3.+1.)-.35)*1.5+(r-.5)*.24,(h(g*5.+2.)-.5)*1.6+(r4-.5)*.3);vec3 G;float hit=.66;dead=0.;
  if(at_.y<.5){int la=int(at_.w);vec4 f=vec4(-9.);for(int k=0;k<(la==5?4:1);k++){vec4 g2=texelFetch(F,ivec3(int(h(r4*31.+float(k)*7.+c)*255.),int(h(r*91.+c+float(k)*3.)*${PH}.),la),0);if(g2.x>f.x)f=g2;}G=la==9?warp(9,f.xyz,t)+vec3(.0,.02,.05):place(f.xyz,xg)+vec3(.05,.01,.06);}
 else{float vm=floor(r*11.);vec3 vv=vic(vm);float j=at_.y<1.5?(vm<at_.z+1.?vv.x+vv.y*27.:floor(h(r*51.+c)*395.)):floor(h(r*77.+c)*395.);G=slab(j)+vec3((r2-.5)*.05,at_.y<1.5?(vm<at_.z?.02:.30+.3*r4):.20,.02);O=vec3((h(g*3.+1.)-.5)*3.6,1.1+.4*r4,-1.2+(r-.5));}
 float e=clamp(u/hit,0.,1.);float ee=e*e*(3.-2.*e);vec3 M=mix(O,G,.45)+vec3(0.,.28*sin(g*2.1+t*.2),.40*cos(g*1.7+t*.23));vec3 p=mix(mix(O,M,ee),mix(M,G,ee),ee);float k=sin(PI*e);p+=k*.12*vec3(sin(e*9.+g+r),cos(e*8.+g*2.+r2*2.),sin(e*7.+r3*6.));p+=(1.-e)*.05*vec3(sin(t*3.+r*40.),cos(t*2.7+r2*40.),0.);
 if(u>hit){float a=(u-hit)/(1.-hit);dead=a;if(at_.y>.5&&at_.y<1.5){p=G+vec3(0.,.012*sin(t*6.+r*30.),0.)+.05*vec3(sin(t*2.+r*50.),abs(cos(t*1.7+r2*50.)),cos(t*2.2+r3*40.));dead=0.;}else{vec3 b=normalize(vec3(.8,.5*(r-.2),(r2-.5)*1.6));p=G+b*a*.42-vec3(0.,.75*a*a,0.);}}
 return p;}
void main(){int i=gl_InstanceID;float d,d2;vec3 p=A(i,T,d),q=A(i,T+.03,d2),n;float r=h(float(i)+.2);if(distance(p,q)>.4)q=p+vec3(-.01,0.,0.);float sz=(.0052+.005*r)*step(r,at_.x);vec3 v=dart(gl_VertexID,p,q,sz,n);gl_Position=proj(v);float g=abs(dot(n,normalize(vec3(.5,.7,.5))));vec3 c=mix(vec3(.95,.25,.05),vec3(1.,.80,.52),smoothstep(.35,.95,g))*(.45+.85*g);c=mix(c,vec3(.14,.17,.22)*(.4+g),smoothstep(0.,.35,d));c*=1.-smoothstep(.7,1.,d);col=vec4(c,1);if(d>.97)gl_Position=vec4(9,9,9,1);}`,
`#version 300 es
precision highp float;in vec4 col;out vec4 o;void main(){o=col;}`);
/* guardian relief: real depth, one colour family */
const GX=small?192:320,GY=small?108:180;
const P_REL=prog(COM+`uniform sampler2DArray I,D;uniform vec4 rl;/*layer,alpha,useB*/out vec2 uv;out float zz;void main(){int q=gl_VertexID/6,k=gl_VertexID%6;ivec2 g=ivec2(q%${GX},q/${GX})+ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);uv=vec2(g)/vec2(${GX}.,${GY}.);int l=int(rl.x);float z=texture(D,vec3(uv,rl.x)).r;vec3 p=vec3((uv.x-.5)*1.77778,.5-uv.y,z*.42-.10);p=warp(l,p,T);p=place(p,rl.z>.5?xb:xa);zz=z;gl_Position=proj(p);}`,
COM+`uniform sampler2DArray I,D;uniform vec4 rl;uniform float mt;in vec2 uv;in float zz;out vec4 o;void main(){vec2 m=uv;int l=int(rl.x);float dot_=1.;if(mt>.5&&mt<1.5){vec2 g=vec2(152.,85.5),q=fract(uv*g)-.5;m=(floor(uv*g)+.5)/g;float vv=textureLod(I,vec3(m,rl.x),3.).r;float R=.47*sqrt(clamp(vv*1.5,0.,1.)),aa=fwidth(uv.x*g.x);dot_=smoothstep(R+aa,R-aa,length(q))*step(.05,vv);}float v=mt>.5&&mt<1.5?textureLod(I,vec3(m,rl.x),3.).r*1.25:texture(I,vec3(m,rl.x)).r;if(l==0)v*=.86;float n=ns(uv*vec2(32.,18.))*.6+ns(uv*vec2(90.,50.))*.4;float a=smoothstep(n-.1,n+.1,rl.y*1.2-.1);float e=smoothstep(0.,.05,uv.x)*smoothstep(1.,.93,uv.x)*smoothstep(0.,.06,uv.y)*smoothstep(1.,.93,uv.y);if(l==3||l==0){vec2 c=(uv-.55)*vec2(1.5,1.7);e*=smoothstep(1.,.45,length(c));}
 vec3 c=mix(vec3(0),vec3(.020,.055,.15),smoothstep(0.,.2,v));c=mix(c,vec3(.10,.25,.66),smoothstep(.15,.5,v));c=mix(c,vec3(.50,.69,1.),smoothstep(.45,.8,v));c=mix(c,vec3(.95,.98,1.),smoothstep(.75,1.,v));if(mt>1.5){c=mix(vec3(.012,.018,.03),vec3(.30,.36,.45),smoothstep(.03,.45,v));c=mix(c,vec3(.93,.95,.98),smoothstep(.35,.95,v));c*=smoothstep(.015,.09,v);}c*=dot_;if(mt>2.5)c*=smoothstep(.502,.498,uv.x);if(l==4){float s=step(abs(uv.x-.5),.0135);c*=1.-s;}
 o=vec4(c*a*e*rl.w,1);}`);
/* websites as small standing pages */
const P_SLAB=prog(COM+`vec3 vic(float m){float a=h(m*7.7+13.),b=h(m*3.1+2.);return vec3(floor(5.+a*17.),floor(2.+b*5.),0.);}uniform vec4 sl;/*alpha,fallen,mode,one*/uniform vec4 on;/*x,y,scale*/out vec2 uv;out vec4 c;void main(){int j=gl_InstanceID,k=gl_VertexID%6;vec2 g=vec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);uv=g;float J=float(j);vec3 p;float hot=0.;
 if(sl.w>.5){p=vec3((g.x-.5)*.165,(g.y-.5)*.115,0.);p=place(p+vec3(.447,-.377,.05),xg);c=vec4(1.,1.,1.,sl.x);}
 else{float cc=mod(J,27.),r=floor(J/27.);vec3 b=vec3((cc-13.)*.135,-.40,1.0-r*.27);float w=0.;if(sl.z<1.5){for(int m=0;m<11;m++){vec3 v=vic(float(m));if(abs(v.x+v.y*27.-J)<.5)hot=max(hot,s5(sl.y-float(m)));}w=hot*1.2;}float in_=s5(sl.x*1.7-.7*length(vec2(cc-13.,r-4.))/15.);vec3 q=vec3((g.x-.5)*.088,g.y*.062*in_,0.);float cw=cos(w),sw=sin(w);q=vec3(q.x,q.y*cw,-q.y*sw);p=b+q;float f=clamp(1.05+b.z*.28,.12,1.);c=vec4(mix(vec3(.60,.70,.86),vec3(1.,.42,.13)*1.5,hot)*f,step(.01,in_));if(sl.z>1.5){float d=length(b.xz-vec2(0.,.73)),w2=mod(T,8.)*.62-.15,on2=smoothstep(w2,w2-.10,d)*(1.-smoothstep(7.2,8.,mod(T,8.))),ed2=smoothstep(.16,.0,abs(d-w2));if(j==40)on2=1.;c.rgb=mix(vec3(.17,.21,.28)*f,vec3(.62,.78,1.15)*1.15*f,on2)+vec3(.55,.75,1.)*ed2*.8*f;}}
 gl_Position=proj(p);}`,`#version 300 es
precision highp float;in vec2 uv;in vec4 c;out vec4 o;float bx(vec2 p,vec4 r){return step(r.x,p.x)*step(p.x,r.z)*step(r.y,p.y)*step(p.y,r.w);}void main(){if(c.a<.02)discard;float v=.86;v-=bx(uv,vec4(0.,.87,1.,1.))*.34;v-=bx(uv,vec4(.08,.60,.52,.72))*.52;v-=bx(uv,vec4(.08,.46,.44,.52))*.34;v-=bx(uv,vec4(.08,.18,.28,.32))*.62;v-=bx(uv,vec4(.62,.16,.92,.74))*.30;o=vec4(c.rgb*v*c.a,1);}`);
const P_TR=prog(Q,`#version 300 es
precision highp float;uniform sampler2D S,O;uniform vec4 k;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*k.xy;vec3 p=texture(O,u+vec2(0.,.0006)).rgb*k.z;vec3 s=texture(S,u).rgb;o=vec4(max(p-.002,s*.8),1);}`);
const P_BL=prog(Q,`#version 300 es
precision highp float;uniform sampler2D S;uniform vec4 k;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*k.xy;vec3 s=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/13.);s+=g*texture(S,u+k.zw*float(i)).rgb;w+=g;}o=vec4(s/w,1);}`);
const P_OUT=prog(Q,COM.replace('#version 300 es\n','#version 300 es\n')+`uniform sampler2D S,O,B;uniform vec4 k;uniform vec4 bg;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*k.xy;vec3 c=max(texture(S,u).rgb,texture(O,u).rgb*.40)+texture(B,u).rgb*.20;vec3 g=vec3(.012,.018,.030)+vec3(.10,.145,.21)*pow(clamp(1.-u.y,0.,1.),2.4)*bg.x;c+=g*(1.-min(1.,dot(c,vec3(.5))));c+=(h2(gl_FragCoord.xy+fract(T)*91.)-.5)*.022;c*=1.-bg.z*smoothstep(bg.w+.13,bg.w-.10,u.x);vec2 vg=(u-.5)*vec2(1.,.9);c*=1.-.55*smoothstep(.30,.75,length(vg));o=vec4(c*bg.y,1);}`);
gl.bindVertexArray(gl.createVertexArray());
let W=0,H=0,ms,res,tr=[],bl=[],budget=2.6e6,ready=false,I,D,F;
const tex=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,F16?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,F16?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h,del(){gl.deleteTexture(t);gl.deleteFramebuffer(f)}}};
function size(){let d=Math.min(devicePixelRatio||1,1.75);const px=innerWidth*innerHeight*d*d;if(px>budget)d*=Math.sqrt(budget/px);const w=Math.round(innerWidth*d),h=Math.round(cv.clientHeight*d);if(w==W&&h==H)return;W=w;H=h;cv.width=W;cv.height=H;if(ms){gl.deleteFramebuffer(ms.f);gl.deleteRenderbuffer(ms.c);gl.deleteRenderbuffer(ms.d);[res,...tr,...bl].forEach(x=>x.del())}
 const f=gl.createFramebuffer(),c=gl.createRenderbuffer(),z=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,F16?gl.RGBA16F:gl.RGBA8,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,z);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,gl.DEPTH_COMPONENT24,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);ms={f,c,d:z};res=tex(W,H);tr=[tex(W>>1,H>>1),tex(W>>1,H>>1)];bl=[tex(W>>2,H>>2),tex(W>>2,H>>2)]}
function blur(a,w,h,r){const b=new Float32Array(w*h);for(let y=0;y<h;y++){let s=0;for(let x=-r;x<w;x++){if(x+r<w)s+=a[y*w+x+r];if(x-r-1>=0)s-=a[y*w+x-r-1];if(x>=0)b[y*w+x]=s/(2*r+1)}}for(let x=0;x<w;x++){let s=0;for(let y=-r;y<h;y++){if(y+r<h)s+=b[(y+r)*w+x];if(y-r-1>=0)s-=b[(y-r-1)*w+x];if(y>=0)a[y*w+x]=s/(2*r+1)}}return a}
function depth(m,w,h,l){const n=w*h,o=new Float32Array(n);if(l==0){for(let i=0;i<n;i++){const x=((i%w)/w-.5)*1.7778-.178,y=.5-(i/w|0)/h,r=Math.hypot(x,y*1.05)/.62;o[i]=r<1?Math.sqrt(1-r*r)*.8:0}return o}
 if(l==3){for(let i=0;i<n;i++)o[i]=.25+.35*m[i]/255+.25*Math.cos(((i/w|0)/h-.5)*2.4);return blur(o,w,h,1)}
 const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=m[i]>26?1:0;blur(a,w,h,l==5?4:2);const out=new Uint8Array(n),st=[];for(let x=0;x<w;x++){st.push(x,(h-1)*w+x)}for(let y=0;y<h;y++)st.push(y*w,y*w+w-1);const th=l==5?.16:.2;while(st.length){const i=st.pop();if(out[i]||a[i]>th)continue;out[i]=1;const x=i%w;if(x)st.push(i-1);if(x<w-1)st.push(i+1);if(i>=w)st.push(i-w);if(i<n-w)st.push(i+w)}
 const s=new Float32Array(n),b=new Float32Array(n);for(let i=0;i<n;i++)s[i]=b[i]=out[i]?0:1;blur(b,w,h,5);blur(s,w,h,l==5?9:16);blur(s,w,h,l==5?6:10);for(let i=0;i<n;i++)o[i]=out[i]?0:Math.sqrt(Math.max(0,s[i]*b[i]))*(l==1?.75:.95)+.10*m[i]/255;return blur(o,w,h,1)}
function fill(l,fn){const o=new Float32Array(PW*96*4);for(let i=0;i<PW*96;i++){const p=fn(i);o.set(p,i*4)}gl.bindTexture(gl.TEXTURE_2D_ARRAY,F);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,l,PW,PH,1,gl.RGBA,gl.FLOAT,o,0)}
function sampler(m,w,h,pw,th=14){const c=new Float32Array(w*h);let s=0;for(let i=0;i<w*h;i++){const v=m[i];s+=v>th?Math.pow(v/255,pw):0;c[i]=s}return()=>{const r=Math.random()*s;let a=0,b=w*h-1;while(a<b){const k=(a+b)>>1;c[k]<r?a=k+1:b=k}return a}}
const slab=j=>[(j%27-13)*.135,-.40,1-(j/27|0)*.27];
async function load(){const arr=(f,w,h,l,ty)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,ty?1:5,f,w,h,l);const m=ty==2?gl.NEAREST:gl.LINEAR;gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,ty?m:gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,m);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
 I=arr(gl.R8,1600,900,6,0);D=arr(gl.R8,480,270,6,1);F=arr(gl.RGBA32F,PW,PH,L,2);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 const c=document.createElement('canvas'),w=c.width=480,h=c.height=270,x=c.getContext('2d',{willReadFrequently:true});const names=['eye','whale','cell','armor','stone','giant'];
 const ims=await Promise.all(names.map(async n=>{const i=new Image;i.src=IMG[n];await i.decode();return i}));
 for(let l=0;l<6;l++){gl.bindTexture(gl.TEXTURE_2D_ARRAY,I);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,l,1600,900,1,gl.RED,gl.UNSIGNED_BYTE,ims[l]);x.drawImage(ims[l],0,0,w,h);const d=x.getImageData(0,0,w,h).data,m=new Uint8Array(w*h);for(let j=0;j<m.length;j++)m[j]=d[j*4];const z=depth(m,w,h,l),zb=new Uint8Array(w*h);for(let j=0;j<m.length;j++)zb[j]=Math.min(255,z[j]*255);gl.bindTexture(gl.TEXTURE_2D_ARRAY,D);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,l,w,h,1,gl.RED,gl.UNSIGNED_BYTE,zb);
  // some agents fly the bright lines, others fill the body
  const body=new Uint8Array(m);for(let j=0;j<m.length;j++)body[j]=Math.max(m[j],l==0||l==3?0:Math.min(90,z[j]*150));const a=sampler(m,w,h,1.6,30),b=sampler(body,w,h,1,12);
  fill(l,i=>{const k=(i%10<(l==5?6:7))?a():b();const px=((k%w+Math.random())/w-.5)*1.77778,py=.5-((k/w|0)+Math.random())/h;let br=m[k]/255;if(l==0||l==3){const r=Math.hypot((px/1.7778-.05)*1.5,py*1.7);if(r>.8&&Math.random()<(r-.8)*3)br*=.2}return[px,py,z[k]*.42-.10+.004+(Math.random()-.5)*.012,.18+.82*br]})}
 gl.bindTexture(gl.TEXTURE_2D_ARRAY,I);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);const g=()=>Math.random()+Math.random()+Math.random()-1.5;
 fill(6,i=>{const a=Math.random()*6.283,r=1.3+Math.random()*1.1;return[Math.cos(a)*r*1.3,.30+g()*.5,Math.sin(a)*r-.9,.35]});
 fill(7,i=>{const j=i%NS,s=slab(j),a=Math.random()*6.283,r=.045+.022*Math.random();return[s[0]+Math.cos(a)*r,s[1]+.035+.075*Math.random(),s[2]+Math.sin(a)*r,.5+.5*Math.random()]});
 {const pts=[];while(pts.length<9000){const X=Math.random()*2-1,Y=Math.random()*2-1,y=Math.abs(Y);if(X*X+Y*Y>1)continue;const g_=.22,R=(1+g_*g_)/(2*g_),hw=Math.sqrt(Math.max(0,R*R-Y*Y))-(R-g_);if(Math.abs(X)<hw+.012)continue;pts.push([X*.36,Y*.36])}fill(8,i=>{const p=pts[i%pts.length];return[p[0],p[1],(Math.random()-.5)*.10,p[0]<0?.55+.3*Math.random():1]})}
 fill(9,i=>{const d=i%50,u=Math.random(),x=-1+(d+.5)/50*2+(Math.random()-.5)*.018,e=Math.random()<.35;return[x,-.34+(e?.995+.005*u:Math.pow(u,.8))*.31,(Math.random()-.5)*.03,e?1:.25+.45*u]});
 ready=true}
const use=(P,t)=>{gl.useProgram(P.p);if(t!==undefined){gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.f:null);gl.viewport(0,0,t?t.w:W,t?t.h:H)}return P.u},bind=(u,i,t,k)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(k||gl.TEXTURE_2D,t);gl.uniform1i(u,i)};
let ac=0,fc=0,wipe=1;
function frame(s,T,dt){if(!ready)return;ac+=dt;if(++fc==60){if(ac/60>.026&&budget>6e5)budget*=.65;ac=fc=0}size();const A=W/H,A3=gl.TEXTURE_2D_ARRAY;const com=u=>{gl.uniform1f(u.T,T);gl.uniform4f(u.cam,0,s.pitch,A,2.6);gl.uniform4fv(u.xa,s.xa);gl.uniform4fv(u.xb,s.xb);gl.uniform4fv(u.xg,s.xg);gl.uniform1f(u.dv,s.def);gl.uniform4fv(u.ptr,s.ptr)};
 gl.bindFramebuffer(gl.FRAMEBUFFER,ms.f);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);let u;
 gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 for(const[l,a,b]of[[s.a,s.ra,0],[s.b,s.rb,1]])if(l<6&&a>.01){u=use(P_REL);com(u);bind(u.I,0,I,A3);bind(u.D,1,D,A3);gl.uniform4f(u.rl,l,a,b,b?s.lb:s.la);gl.uniform1f(u.mt,[0,1,0,2,3,0][l]);gl.drawArrays(gl.TRIANGLES,0,GX*GY*6)}
 gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
 if(s.one>.01||s.slabs>.01){u=use(P_SLAB);com(u);if(s.slabs>.01){gl.uniform4f(u.sl,s.slabs,s.fallen,s.smode,0);gl.drawArraysInstanced(gl.TRIANGLES,0,6,NS)}if(s.one>.01){gl.uniform4f(u.sl,s.one,0,0,1);gl.drawArrays(gl.TRIANGLES,0,6)}}
 u=use(P_DEF);com(u);bind(u.F,0,F,A3);gl.uniform4f(u.st,s.a,s.b,s.e,s.free);gl.uniform4f(u.ln,s.ra*(s.la>.9),s.rb*(s.lb>.9),0,0);gl.drawArraysInstanced(gl.TRIANGLES,0,6,N);
 if(s.att>.01){u=use(P_ATT);com(u);bind(u.F,0,F,A3);gl.uniform4f(u.at_,s.att,s.amode,s.fallen,s.al);gl.drawArraysInstanced(gl.TRIANGLES,0,6,AN)}
 gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,res.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 u=use(P_TR,tr[1]);bind(u.S,0,res.t);bind(u.O,1,tr[0].t);gl.uniform4f(u.k,1/tr[1].w,1/tr[1].h,wipe?0:Math.pow(.02,dt),0);wipe=0;gl.drawArrays(gl.TRIANGLES,0,3);tr.reverse();
 for(let i=0;i<2;i++){u=use(P_BL,bl[i]);bind(u.S,0,i?bl[0].t:tr[0].t);gl.uniform4f(u.k,1/bl[i].w,1/bl[i].h,i?0:1.6/bl[i].w,i?1.6/bl[i].h:0);gl.drawArrays(gl.TRIANGLES,0,3)}
 u=use(P_OUT,null);com(u);bind(u.S,0,res.t);bind(u.O,1,tr[0].t);bind(u.B,2,bl[1].t);gl.uniform4f(u.k,1/W,1/H,0,0);gl.uniform4f(u.bg,s.bg,s.fade,s.mask,s.mx);gl.drawArrays(gl.TRIANGLES,0,3)}
return{ok:true,load,frame,wipe:()=>wipe=1}})();
