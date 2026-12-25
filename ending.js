/* two scenes: the fast shots from the real world, and the drawing that becomes one clean logo */
const END=(()=>{'use strict';const $=q=>document.querySelector(q),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),out=x=>1-Math.pow(1-cl(x),3),io=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2},ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const S={clean:0,covers:false,tick,reset};let ts=0,tl=0,pick=-1,pt=0;
/* ---- fast shots: five cuts, then the camera stays on the city ---- */
const sh=[...document.querySelectorAll('.sh')],bt=[...document.querySelectorAll('#strip button')],row=$('#strip>div'),strip=$('#strip'),over=$('.over'),N=sh.length,CUT=.62,START=.35;
bt.forEach((b,i)=>b.onclick=()=>{pick=i;pt=0;if(ts<START+CUT*(N-1))ts=START+CUT*(N-1)+2.4});
function shots(dt,RM){ts=RM?99:ts+dt;pt+=dt;const end=START+CUT*(N-1),auto=ts<START?0:Math.min(N-1,Math.floor((ts-START)/CUT)),n=pick<0?auto:pick,t=pick<0?ts-(n?START+n*CUT:0):pt,done=ts>end+.4;
 sh.forEach((e,i)=>{e.style.visibility=i==n?'visible':'hidden'});const e=sh[n],last=n==N-1,z=RM?1:last?1.0+.16*Math.exp(-t/2.2):1.035+.085*Math.exp(-t*5)+.012*t;e.style.transform=`scale(${z.toFixed(4)})`;
 if(last){const r=RM||pick==n?120:ss(0,1,(t-.55)/3.4)*120;e.lastElementChild.style.setProperty('--r',r.toFixed(2)+'vmax')}
 strip.classList.toggle('dock',done);over.classList.toggle('in',ts>end+1.3&&last);bt.forEach((b,i)=>i==n?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
 row.style.setProperty('--at',n)}
/* ---- from drawing to logo ---- */
document.querySelectorAll('.sh img').forEach(i=>i.decode&&i.decode().catch(()=>{}));
const NS='http://www.w3.org/2000/svg',svg=$('#build'),gd=$('#gd'),lb=$('#lb'),lk=$('#lk'),cm=$('#cmr'),cw=$('#cwr'),fin=$('.fin');
const mk=(p,n,a={})=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e};
const H=mk(gd,'path',{pathLength:1}),V=mk(gd,'path',{pathLength:1}),TT=mk(gd,'path',{pathLength:1}),BB=mk(gd,'path',{pathLength:1}),C0=mk(gd,'circle',{pathLength:1}),CL=mk(gd,'circle',{pathLength:1}),CR=mk(gd,'circle',{pathLength:1}),RA=mk(gd,'path',{pathLength:1}),RB=mk(gd,'path',{pathLength:1}),nodes=[...Array(8)].map(()=>mk(lb,'rect',{width:7,height:7,fill:'#050912',stroke:'#C9DBFF'})),t1=mk(lb,'text'),t2=mk(lb,'text');t1.textContent='R 50';t2.textContent='R 114.6';
const STOPS=[118,178.9,235.7,286.1,323.5,377.5,396.2,448.5,503];
const dash=(e,p)=>{e.setAttribute('stroke-dasharray','1 1');e.setAttribute('stroke-dashoffset',(1-cl(p)).toFixed(4));e.style.opacity=p>0?1:0};
function build(dt,RM,W,Hh,mo){tl=RM?99:tl+dt;const t=tl,R0=(mo?.36*.5:.36*.82)*Hh,X0=W/2,Y0=.38*Hh,LW=Math.min(W*.8,720),q=io((t-4.0)/1.0),k0=R0/50,k1=LW/503.7,k=k0+(k1-k0)*q,cx=X0+((W-LW)/2+50*k1-X0)*q,R=50*k0,big=114.6*k0,off=102.6*k0;
 svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`);
 H.setAttribute('d',`M0 ${Y0}H${W}`);V.setAttribute('d',`M${X0} ${Hh}V0`);TT.setAttribute('d',`M${W} ${Y0-R}H0`);BB.setAttribute('d',`M0 ${Y0+R}H${W}`);
 for(const[c,x,r]of[[C0,X0,R],[CL,X0-off,big],[CR,X0+off,big]]){c.setAttribute('cx',x);c.setAttribute('cy',Y0);c.setAttribute('r',r)}
 const a=-.78,b=2.55;RA.setAttribute('d',`M${X0} ${Y0}L${X0+Math.cos(a)*R} ${Y0+Math.sin(a)*R}`);RB.setAttribute('d',`M${X0+off} ${Y0}L${X0+off+Math.cos(b)*big} ${Y0+Math.sin(b)*big}`);
 const o=out;dash(H,o((t-.1)/1));dash(V,o((t-.2)/1));dash(TT,o((t-.5)/1));dash(BB,o((t-.6)/1));dash(C0,io((t-.35)/1.3));dash(CL,io((t-.7)/1.6));dash(CR,io((t-.8)/1.6));dash(RA,o((t-1.3)/.6));dash(RB,o((t-1.5)/.6));
 const gone=1-ss(3.7,4.25,t);gd.style.opacity=.85*gone;lb.style.opacity=gone;
 const P=[[X0,Y0],[X0,Y0-R],[X0,Y0+R],[X0-R,Y0],[X0+R,Y0],[X0-off,Y0],[X0+off,Y0],[X0+off+Math.cos(b)*big,Y0+Math.sin(b)*big]];nodes.forEach((n,i)=>{const s=out((t-.9-i*.09)/.25);n.setAttribute('x',P[i][0]-3.5);n.setAttribute('y',P[i][1]-3.5);n.style.opacity=s});
 t1.setAttribute('x',X0+Math.cos(a)*R+12);t1.setAttribute('y',Y0+Math.sin(a)*R-6);t2.setAttribute('x',X0+off+12);t2.setAttribute('y',Y0-12);t1.style.opacity=ss(1.6,1.9,t);t2.style.opacity=mo?0:ss(1.8,2.1,t);
 /* the wipe opens from the slit outwards and leaves one solid shape */
 const w=io((t-2.75)/.8);cm.setAttribute('x',50-51*w);cm.setAttribute('width',102*w);S.clean=ss(3.0,3.5,t);
 lk.setAttribute('transform',`translate(${cx-50*k} ${Y0-50*k}) scale(${k})`);const n=Math.floor(cl((t-4.55)/.62)*8+.001);cw.setAttribute('width',Math.max(0,STOPS[n]-112));fin.classList.toggle('in',t>5.3)}
function reset(){ts=tl=0;pick=-1;S.clean=0}
let was=0;function tick(k,dt,RM,W,Hh,mo){if(k==10){if(was!=10){ts=0;pick=-1}shots(dt,RM)}else if(was==10)strip.classList.remove('dock');S.covers=k==10&&ts>.4;
 if(k==11){if(was!=11)tl=0;build(dt,RM,W,Hh,mo)}else S.clean=Math.max(0,S.clean-dt*2);was=k}
return S})();
