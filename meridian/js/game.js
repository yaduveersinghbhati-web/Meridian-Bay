'use strict';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
function rng(seed){let s=seed>>>0;const f=()=>{s=s+0x6D2B79F5>>>0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};f.range=(a,b)=>a+f()*(b-a);f.int=(a,b)=>Math.floor(a+f()*(b-a+1));f.pick=a=>a[Math.floor(f()*a.length)];return f}
function hash2(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return lerp(lerp(hash2(xi,yi),hash2(xi+1,yi),u),lerp(hash2(xi,yi+1),hash2(xi+1,yi+1),u),v)}
function fbm(x,y,o=4){let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*vnoise(x*f,y*f);f*=2.03;a*=.5}return s}
function ridged(x,y){let s=0,a=.55,f=1;for(let i=0;i<4;i++){const n=1-Math.abs(vnoise(x*f+i*7.1,y*f+i*3.3)*2-1);s+=a*n*n;f*=2.1;a*=.48}return s}
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];

/* ---- column-major 4x4 ---- */
const M4={
 mul(o,a,b){for(let c=0;c<4;c++){const b0=b[c*4],b1=b[c*4+1],b2=b[c*4+2],b3=b[c*4+3];for(let r=0;r<4;r++)o[c*4+r]=a[r]*b0+a[4+r]*b1+a[8+r]*b2+a[12+r]*b3}return o},
 /* T * Ry(yaw) * Rx(pitch) * Rz(roll) * S */
 compose(o,x,y,z,yaw=0,pitch=0,roll=0,sx=1,sy=1,sz=1){
  const cy=Math.cos(yaw),syw=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  o[0]=(cy*cr+syw*sp*sr)*sx;o[1]=cp*sr*sx;o[2]=(-syw*cr+cy*sp*sr)*sx;o[3]=0;
  o[4]=(-cy*sr+syw*sp*cr)*sy;o[5]=cp*cr*sy;o[6]=(syw*sr+cy*sp*cr)*sy;o[7]=0;
  o[8]=syw*cp*sz;o[9]=-sp*sz;o[10]=cy*cp*sz;o[11]=0;
  o[12]=x;o[13]=y;o[14]=z;o[15]=1;return o},
 new(){const m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m},
 perspective(o,fov,asp,n,f){const t=1/Math.tan(fov/2);o.fill(0);o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o},
 ortho(o,r,t,n,f){o.fill(0);o[0]=1/r;o[5]=1/t;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o},
 lookAt(o,e,c,up){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;
  let xx=up?up[1]*zz-up[2]*zy:zz,xy=up?up[2]*zx-up[0]*zz:0,xz=up?up[0]*zy-up[1]*zx:-zx;l=Math.hypot(xx,xy,xz)||1;xx/=l;xy/=l;xz/=l;
  const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  o[0]=xx;o[1]=yx;o[2]=zx;o[3]=0;o[4]=xy;o[5]=yy;o[6]=zy;o[7]=0;o[8]=xz;o[9]=yz;o[10]=zz;o[11]=0;
  o[12]=-(xx*e[0]+xy*e[1]+xz*e[2]);o[13]=-(yx*e[0]+yy*e[1]+yz*e[2]);o[14]=-(zx*e[0]+zy*e[1]+zz*e[2]);o[15]=1;return o},
 invert(o,m){const a=m,inv=new Array(16);
  inv[0]=a[5]*a[10]*a[15]-a[5]*a[11]*a[14]-a[9]*a[6]*a[15]+a[9]*a[7]*a[14]+a[13]*a[6]*a[11]-a[13]*a[7]*a[10];
  inv[4]=-a[4]*a[10]*a[15]+a[4]*a[11]*a[14]+a[8]*a[6]*a[15]-a[8]*a[7]*a[14]-a[12]*a[6]*a[11]+a[12]*a[7]*a[10];
  inv[8]=a[4]*a[9]*a[15]-a[4]*a[11]*a[13]-a[8]*a[5]*a[15]+a[8]*a[7]*a[13]+a[12]*a[5]*a[11]-a[12]*a[7]*a[9];
  inv[12]=-a[4]*a[9]*a[14]+a[4]*a[10]*a[13]+a[8]*a[5]*a[14]-a[8]*a[6]*a[13]-a[12]*a[5]*a[10]+a[12]*a[6]*a[9];
  inv[1]=-a[1]*a[10]*a[15]+a[1]*a[11]*a[14]+a[9]*a[2]*a[15]-a[9]*a[3]*a[14]-a[13]*a[2]*a[11]+a[13]*a[3]*a[10];
  inv[5]=a[0]*a[10]*a[15]-a[0]*a[11]*a[14]-a[8]*a[2]*a[15]+a[8]*a[3]*a[14]+a[12]*a[2]*a[11]-a[12]*a[3]*a[10];
  inv[9]=-a[0]*a[9]*a[15]+a[0]*a[11]*a[13]+a[8]*a[1]*a[15]-a[8]*a[3]*a[13]-a[12]*a[1]*a[11]+a[12]*a[3]*a[9];
  inv[13]=a[0]*a[9]*a[14]-a[0]*a[10]*a[13]-a[8]*a[1]*a[14]+a[8]*a[2]*a[13]+a[12]*a[1]*a[10]-a[12]*a[2]*a[9];
  inv[2]=a[1]*a[6]*a[15]-a[1]*a[7]*a[14]-a[5]*a[2]*a[15]+a[5]*a[3]*a[14]+a[13]*a[2]*a[7]-a[13]*a[3]*a[6];
  inv[6]=-a[0]*a[6]*a[15]+a[0]*a[7]*a[14]+a[4]*a[2]*a[15]-a[4]*a[3]*a[14]-a[12]*a[2]*a[7]+a[12]*a[3]*a[6];
  inv[10]=a[0]*a[5]*a[15]-a[0]*a[7]*a[13]-a[4]*a[1]*a[15]+a[4]*a[3]*a[13]+a[12]*a[1]*a[7]-a[12]*a[3]*a[5];
  inv[14]=-a[0]*a[5]*a[14]+a[0]*a[6]*a[13]+a[4]*a[1]*a[14]-a[4]*a[2]*a[13]-a[12]*a[1]*a[6]+a[12]*a[2]*a[5];
  inv[3]=-a[1]*a[6]*a[11]+a[1]*a[7]*a[10]+a[5]*a[2]*a[11]-a[5]*a[3]*a[10]-a[9]*a[2]*a[7]+a[9]*a[3]*a[6];
  inv[7]=a[0]*a[6]*a[11]-a[0]*a[7]*a[10]-a[4]*a[2]*a[11]+a[4]*a[3]*a[10]+a[8]*a[2]*a[7]-a[8]*a[3]*a[6];
  inv[11]=-a[0]*a[5]*a[11]+a[0]*a[7]*a[9]+a[4]*a[1]*a[11]-a[4]*a[3]*a[9]-a[8]*a[1]*a[7]+a[8]*a[3]*a[5];
  inv[15]=a[0]*a[5]*a[10]-a[0]*a[6]*a[9]-a[4]*a[1]*a[10]+a[4]*a[2]*a[9]+a[8]*a[1]*a[6]-a[8]*a[2]*a[5];
  let d=a[0]*inv[0]+a[1]*inv[4]+a[2]*inv[8]+a[3]*inv[12];d=1/d;for(let i=0;i<16;i++)o[i]=inv[i]*d;return o}
};

/* ---- materials ---- */
const MAT={MATTE:0,ROAD:1,PAVE:2,CURTAIN:3,MASONRY:4,GRASS:5,PAINT:6,GLASS:7,GLOW:8,METAL:9,RUBBER:10,WATER:11,TERRAIN:12,FOLIAGE:13,WOOD:14,BRICK:15,ROOF:16,TINT:17,LAMP:18,ASPHALT:19,SIGN:20,TILE:21,SKIN:22};
const INSIDE=128;

/* ---- mesh builder: pos3 normal3 uv2 rgba8 (mat in alpha) ---- */
class MB{
 constructor(){this.cap=256;this.n=0;this.buf=new ArrayBuffer(this.cap*36);this.f=new Float32Array(this.buf);this.u=new Uint8Array(this.buf);this.idx=[];this.r=255;this.g=255;this.b=255;this.m=0;this.ox=0;this.oy=0;this.oz=0;this.cy=1;this.sy=0;this.min=[1e9,1e9,1e9];this.max=[-1e9,-1e9,-1e9]}
 col(c,m){if(typeof c==='number'){this.r=c>>16&255;this.g=c>>8&255;this.b=c&255}else{this.r=c[0]*255;this.g=c[1]*255;this.b=c[2]*255}if(m!==undefined)this.m=m;return this}
 at(x=0,y=0,z=0,yaw=0){this.ox=x;this.oy=y;this.oz=z;this.cy=Math.cos(yaw);this.sy=Math.sin(yaw);return this}
 v(x,y,z,nx,ny,nz,u=0,v=0){
  if(this.n>=this.cap){this.cap*=2;const b=new ArrayBuffer(this.cap*36);new Uint8Array(b).set(this.u);this.buf=b;this.f=new Float32Array(b);this.u=new Uint8Array(b)}
  const c=this.cy,s=this.sy,X=this.ox+x*c+z*s,Y=this.oy+y,Z=this.oz-x*s+z*c,o=this.n*9,f=this.f;
  f[o]=X;f[o+1]=Y;f[o+2]=Z;f[o+3]=nx*c+nz*s;f[o+4]=ny;f[o+5]=-nx*s+nz*c;f[o+6]=u;f[o+7]=v;
  const k=o*4+32,a=this.u;a[k]=this.r;a[k+1]=this.g;a[k+2]=this.b;a[k+3]=this.m;
  const mn=this.min,mx=this.max;if(X<mn[0])mn[0]=X;if(Y<mn[1])mn[1]=Y;if(Z<mn[2])mn[2]=Z;if(X>mx[0])mx[0]=X;if(Y>mx[1])mx[1]=Y;if(Z>mx[2])mx[2]=Z;
  return this.n++}
 tri(a,b,c){this.idx.push(a,b,c)}
 q(a,b,c,d){this.idx.push(a,b,c,a,c,d)}
 /* flat quad from 4 points in order */
 face(p0,p1,p2,p3,uv){
  let ax=p2[0]-p0[0],ay=p2[1]-p0[1],az=p2[2]-p0[2],bx=p3[0]-p1[0],by=p3[1]-p1[1],bz=p3[2]-p1[2];
  let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  if(!uv){const w=Math.hypot(p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]),h=Math.hypot(p3[0]-p0[0],p3[1]-p0[1],p3[2]-p0[2]);uv=[[0,0],[w,0],[w,h],[0,h]]}
  const i=[p0,p1,p2,p3].map((p,k)=>this.v(p[0],p[1],p[2],nx,ny,nz,uv[k][0],uv[k][1]));this.q(i[0],i[1],i[2],i[3])}
 /* horizontal quad facing up */
 flat(x0,z0,x1,z1,y){const a=this.v(x0,y,z0,0,1,0,x0,z0),b=this.v(x1,y,z0,0,1,0,x1,z0),c=this.v(x1,y,z1,0,1,0,x1,z1),d=this.v(x0,y,z1,0,1,0,x0,z1);this.q(a,b,c,d)}
 box(x,y,z,w,h,d){const a=x-w/2,A=x+w/2,b=y-h/2,B=y+h/2,c=z-d/2,C=z+d/2;
  this.face([a,b,C],[A,b,C],[A,B,C],[a,B,C]);this.face([A,b,c],[a,b,c],[a,B,c],[A,B,c]);
  this.face([A,b,C],[A,b,c],[A,B,c],[A,B,C]);this.face([a,b,c],[a,b,C],[a,B,C],[a,B,c]);
  this.face([a,B,C],[A,B,C],[A,B,c],[a,B,c]);this.face([a,b,c],[A,b,c],[A,b,C],[a,b,C])}
 /* box with rounded edges and smooth normals */
 rbox(x,y,z,w,h,d,r,seg=3){
  r=Math.min(r,w/2,h/2,d/2)*.999;const H=[w/2,h/2,d/2];
  const axis=hh=>{const a=[];for(let i=0;i<=seg;i++)a.push(-hh+r*(1-Math.cos(i/seg*Math.PI/2)));for(let i=0;i<=seg;i++)a.push(hh-r+r*Math.sin(i/seg*Math.PI/2));return a};
  const A=[axis(H[0]),axis(H[1]),axis(H[2])];
  for(let k=0;k<3;k++)for(let s=-1;s<=1;s+=2){
   const i=(k+1)%3,j=(k+2)%3,ai=A[i],aj=A[j],base=this.n,p=[0,0,0],c=[0,0,0],n=[0,0,0];
   for(let q=0;q<aj.length;q++)for(let t=0;t<ai.length;t++){
    p[k]=s*H[k];p[i]=ai[t];p[j]=aj[q];let l=0;
    for(let e=0;e<3;e++){c[e]=clamp(p[e],-H[e]+r,H[e]-r);n[e]=p[e]-c[e];l+=n[e]*n[e]}
    l=Math.sqrt(l)||1;for(let e=0;e<3;e++)n[e]/=l;
    this.v(x+c[0]+n[0]*r,y+c[1]+n[1]*r,z+c[2]+n[2]*r,n[0],n[1],n[2],p[i],p[j])}
   const W=ai.length;for(let q=0;q<aj.length-1;q++)for(let t=0;t<W-1;t++){const o=base+q*W+t;this.q(o,o+1,o+W+1,o+W)}}}
 /* surface of revolution. prof: [radius,y] pairs */
 lathe(x,y,z,prof,seg=16,sx=1,sz=1,vs){
  const base=this.n,P=prof.length;
  for(let i=0;i<P;i++){const a=prof[Math.max(0,i-1)],b=prof[Math.min(P-1,i+1)];let nr=b[1]-a[1],ny=-(b[0]-a[0]),l=Math.hypot(nr,ny)||1;nr/=l;ny/=l;
   for(let s=0;s<=seg;s++){const t=s/seg*TAU,c=Math.cos(t),sn=Math.sin(t);let nx=c*nr/sx,nz=sn*nr/sz,yy=ny,m=Math.hypot(nx,yy,nz)||1;
    this.v(x+c*prof[i][0]*sx,y+prof[i][1],z+sn*prof[i][0]*sz,nx/m,yy/m,nz/m,t*prof[i][0],y+prof[i][1])}}
  for(let i=0;i<P-1;i++)for(let s=0;s<seg;s++){const o=base+i*(seg+1)+s;this.q(o,o+1,o+seg+2,o+seg+1)}}
 cyl(x,y,z,r0,r1,h,seg=12,cap=true){
  const slope=(r0-r1)/h;const base=this.n;
  for(let i=0;i<2;i++){const r=i?r1:r0,yy=y+(i?h:0);for(let s=0;s<=seg;s++){const t=s/seg*TAU,c=Math.cos(t),sn=Math.sin(t),l=Math.hypot(1,slope);this.v(x+c*r,yy,z+sn*r,c/l,slope/l,sn/l,t*r0,yy)}}
  for(let s=0;s<seg;s++){const o=base+s;this.q(o,o+1,o+seg+2,o+seg+1)}
  if(cap)for(let i=0;i<2;i++){const r=i?r1:r0,yy=y+(i?h:0),ny=i?1:-1;if(r<=0)continue;const c=this.v(x,yy,z,0,ny,0,x,z),b=this.n;for(let s=0;s<=seg;s++){const t=s/seg*TAU;this.v(x+Math.cos(t)*r,yy,z+Math.sin(t)*r,0,ny,0,x+Math.cos(t)*r,z+Math.sin(t)*r)}for(let s=0;s<seg;s++)this.tri(c,b+s,b+s+1)}}
 sphere(x,y,z,rx,ry=rx,rz=rx,seg=14,rings=10,from=0,to=1){
  const base=this.n;for(let i=0;i<=rings;i++){const p=-Math.PI/2+(from+(to-from)*i/rings)*Math.PI,cp=Math.cos(p),sp=Math.sin(p);
   for(let s=0;s<=seg;s++){const t=s/seg*TAU,nx=Math.cos(t)*cp,nz=Math.sin(t)*cp;let ax=nx/rx,ay=sp/ry,az=nz/rz,l=Math.hypot(ax,ay,az)||1;this.v(x+nx*rx,y+sp*ry,z+nz*rz,ax/l,ay/l,az/l,t*rx,p*ry)}}
  for(let i=0;i<rings;i++)for(let s=0;s<seg;s++){const o=base+i*(seg+1)+s;this.q(o,o+1,o+seg+2,o+seg+1)}}
 /* tube between two points */
 rod(a,b,r,seg=7){let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const L=Math.hypot(dx,dy,dz)||1;dx/=L;dy/=L;dz/=L;
  let ux=Math.abs(dy)<.9?-dz:1,uy=0,uz=Math.abs(dy)<.9?dx:0,l=Math.hypot(ux,uy,uz);ux/=l;uz/=l;
  const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux,base=this.n;
  for(let i=0;i<2;i++){const p=i?b:a;for(let s=0;s<=seg;s++){const t=s/seg*TAU,c=Math.cos(t),sn=Math.sin(t),nx=ux*c+vx*sn,ny=uy*c+vy*sn,nz=uz*c+vz*sn;this.v(p[0]+nx*r,p[1]+ny*r,p[2]+nz*r,nx,ny,nz,s,i*L)}}
  for(let s=0;s<seg;s++){const o=base+s;this.q(o,o+1,o+seg+2,o+seg+1)}}
 /* extruded footprint (array of [x,z]), smooth at gentle corners */
 prism(pts,y0,y1,o={}){
  const n=pts.length,s1=o.s1===undefined?1:o.s1,s0=o.s0===undefined?1:o.s0,tw=o.tw||0,segY=o.segY||1,bay=o.bay||0;
  let cx=0,cz=0;for(const p of pts){cx+=p[0]/n;cz+=p[1]/n}
  let area=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1]}const sign=area>0?1:-1;
  const E=[];let per=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1e-6;E.push({nx:sign*dz/l,nz:-sign*dx/l,l,u:per});per+=l}
  const us=bay?Math.max(1,Math.round(per/bay))*bay/per:1;
  const xf=(p,t)=>{const k=lerp(s0,s1,t),a=tw*t,c=Math.cos(a),s=Math.sin(a),x=(p[0]-cx)*k,z=(p[1]-cz)*k;return[cx+x*c-z*s,cz+x*s+z*c]};
  const vn=(i,j)=>{const a=E[i],b=E[j];if(a.nx*b.nx+a.nz*b.nz>.72){const x=a.nx+b.nx,z=a.nz+b.nz,l=Math.hypot(x,z);return[x/l,z/l]}return[a.nx,a.nz]};
  for(let i=0;i<n;i++){
   const na=vn(i,(i+n-1)%n),nb=vn(i,(i+1)%n),base=this.n;
   for(let k=0;k<=segY;k++){const t=k/segY,y=lerp(y0,y1,t),a=xf(pts[i],t),b=xf(pts[(i+1)%n],t),an=tw*t,c=Math.cos(an),s=Math.sin(an);
    this.v(a[0],y,a[1],na[0]*c-na[1]*s,0,na[0]*s+na[1]*c,E[i].u*us,y-(o.v0||0));
    this.v(b[0],y,b[1],nb[0]*c-nb[1]*s,0,nb[0]*s+nb[1]*c,(E[i].u+E[i].l)*us,y-(o.v0||0))}
   for(let k=0;k<segY;k++){const q=base+k*2;this.q(q,q+1,q+3,q+2)}}
  if(o.cap!==false){const r=this.r,g=this.g,b=this.b,m=this.m;if(o.capCol!==undefined)this.col(o.capCol,o.capMat||0);
   const T=pts.map(p=>xf(p,1)),c=this.v(cx,y1,cz,0,1,0,cx,cz),base=this.n;for(const p of T)this.v(p[0],y1,p[1],0,1,0,p[0],p[1]);for(let i=0;i<n;i++)this.tri(c,base+i,base+(i+1)%n);
   this.r=r;this.g=g;this.b=b;this.m=m}
  return pts.map(p=>xf(p,1))}
}
function rrect(cx,cz,w,d,r,seg=5){r=Math.min(r,w/2-.01,d/2-.01);const out=[];const C=[[cx+w/2-r,cz+d/2-r,0],[cx-w/2+r,cz+d/2-r,1],[cx-w/2+r,cz-d/2+r,2],[cx+w/2-r,cz-d/2+r,3]];
 for(const[x,z,q]of C)for(let i=0;i<=seg;i++){const a=(q+i/seg)*Math.PI/2;out.push([x+Math.cos(a)*r,z+Math.sin(a)*r])}return out}
function ellipse(cx,cz,rx,rz,n=28){const o=[];for(let i=0;i<n;i++){const a=i/n*TAU;o.push([cx+Math.cos(a)*rx,cz+Math.sin(a)*rz])}return o}
/* let drawing calls chain */
for(const name of['box','rbox','lathe','cyl','sphere','rod','face','flat']){const f=MB.prototype[name];MB.prototype[name]=function(...a){f.apply(this,a);return this}}

/* ================= renderer ================= */
const canvas=document.getElementById('gl');
const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
const SKY_GLSL=`
uniform vec3 uSun,uZenith,uHorizon,uSunCol;uniform float uNight,uTime;
vec3 skyCol(vec3 d){
 float h=max(d.y,0.0);vec3 c=mix(uHorizon,uZenith,pow(h,0.55));
 c=mix(c,uHorizon*0.8,smoothstep(0.0,-0.25,d.y));
 float s=max(dot(d,uSun),0.0);c+=uSunCol*(pow(s,8.0)*0.12+pow(s,64.0)*0.25)*(1.0-uNight);
 return c;}
`;
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aUV;layout(location=3) in vec4 aC;
layout(location=4) in vec4 aM0;layout(location=5) in vec4 aM1;layout(location=6) in vec4 aM2;layout(location=7) in vec4 aM3;layout(location=8) in vec4 aT;
uniform mat4 uVP;uniform float uTime;
out vec3 vW,vN,vC;out vec2 vUV;flat out int vMat;flat out float vIn;
void main(){
 mat4 M=mat4(aM0,aM1,aM2,aM3);vec4 w=M*vec4(aP,1.0);
 int id=int(aC.a*255.0+0.5);bool inside=id>=128;if(inside)id-=128;
 vC=aC.rgb;if(id==6||id==17||id==13||id==22)vC*=aT.rgb;
 if(id==13){float k=clamp(aP.y*0.12,0.0,1.0);w.x+=sin(uTime*1.4+w.x*0.35+w.z*0.21)*0.09*k;w.z+=cos(uTime*1.1+w.z*0.3)*0.06*k;}
 vec3 s2=vec3(dot(aM0.xyz,aM0.xyz),dot(aM1.xyz,aM1.xyz),dot(aM2.xyz,aM2.xyz));
 vN=mat3(M)*(aN/s2);vW=w.xyz;vUV=aUV;vMat=id;vIn=(inside||aT.a<0.5)?1.0:0.0;
 gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
in vec3 vW,vN,vC;in vec2 vUV;flat in int vMat;flat in float vIn;
out vec4 o;
uniform vec3 uCam,uAmbSky,uAmbGnd,uSunLight;
uniform mat4 uL0,uL1;uniform sampler2DShadow uS0,uS1;uniform sampler2D uAtlas;
uniform vec3 uFocus;uniform float uR0,uR1,uFog,uAlpha;
uniform vec3 uLamps[8];uniform vec3 uHeadP,uHeadD;uniform float uHead;
`+SKY_GLSL+`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float band(float x,float a,float b){float w=fwidth(x)*0.75+1e-4;return smoothstep(a-w,a+w,x)*(1.0-smoothstep(b-w,b+w,x));}
float cells(float x,float a,float b){float w=fwidth(x);float f=fract(x);float v=smoothstep(a-w,a+w,f)*(1.0-smoothstep(b-w,b+w,f));return mix(v,b-a,smoothstep(0.25,0.7,w));}
float shadowAt(sampler2DShadow s,mat4 L,vec3 p,float bias){
 vec4 q=L*vec4(p,1.0);vec3 c=q.xyz/q.w*0.5+0.5;if(c.x<0.0||c.x>1.0||c.y<0.0||c.y>1.0||c.z>1.0)return 1.0;
 vec2 t=1.0/vec2(textureSize(s,0));float z=c.z-bias,r=0.0;
 r+=texture(s,vec3(c.xy+t*vec2(-0.8,-0.4),z));r+=texture(s,vec3(c.xy+t*vec2(0.4,-0.8),z));r+=texture(s,vec3(c.xy+t*vec2(0.8,0.4),z));r+=texture(s,vec3(c.xy+t*vec2(-0.4,0.8),z));
 return r*0.25;}
vec3 lin(vec3 c){return c*c*(c*0.2+0.8);}
void main(){
 vec3 N=normalize(vN);vec3 V=uCam-vW;float dist=length(V);V/=dist;
 if(dot(N,V)<0.0&&!gl_FrontFacing)N=N; 
 vec3 base=vC;float spec=0.04,gloss=24.0,refl=0.0,alpha=1.0;vec3 emit=vec3(0.0);
 vec2 uv=vUV;float nearK=1.0-smoothstep(30.0,140.0,dist);
 int m=vMat;
 if(m==1){ /* road: u lateral, v along (0..86) */
  float n=noise(vW.xz*2.5);base*=0.9+0.2*n*nearK+0.1*noise(vW.xz*0.07);
  float u=uv.x,v=uv.y;float inner=band(v,5.0,81.0);
  float yl=(band(u,-0.26,-0.10)+band(u,0.10,0.26))*inner;
  float wl=(band(u,-6.35,-6.18)+band(u,6.18,6.35))*inner;
  wl+=(band(u,-3.62,-3.48)+band(u,3.48,3.62))*cells(v/6.0,0.0,0.5)*inner;
  float cross=(band(v,1.2,4.4)+band(v,81.6,84.8))*cells(u/1.4,0.0,0.5)*band(u,-6.4,6.4);
  float stop=band(v,4.7,5.2)*band(u,-6.4,0.0)+band(v,80.8,81.3)*band(u,0.0,6.4);
  base=mix(base,vec3(0.92,0.70,0.16),clamp(yl,0.0,1.0));base=mix(base,vec3(0.86),clamp(wl+cross+stop,0.0,1.0));
 }else if(m==19){float n=noise(vW.xz*2.5);base*=0.9+0.2*n*nearK+0.1*noise(vW.xz*0.07);}
 else if(m==2){vec2 g=vW.xz/1.6;float l=max(1.0-cells(g.x,0.025,0.975),1.0-cells(g.y,0.025,0.975));base*=1.0-l*0.28;base*=0.93+0.14*h21(floor(g))*nearK;}
 else if(m==21){vec2 g=vW.xz/0.8;float c=mod(floor(g.x)+floor(g.y),2.0);base*=mix(1.0,0.82,c);float l=max(1.0-cells(g.x,0.02,0.98),1.0-cells(g.y,0.02,0.98));base*=1.0-l*0.3;spec=0.25;gloss=60.0;}
 else if(m==3){ /* glass curtain wall */
  float bay=2.4,fh=3.6;vec2 g=vec2(uv.x/bay,uv.y/fh);
  float gw=cells(g.x,0.035,0.965)*cells(g.y,0.10,0.94);
  vec2 id=floor(g);float r=h21(id+floor(vC.rg*37.0));float far=smoothstep(0.25,0.7,fwidth(g.x));r=mix(r,0.5,far);
  vec3 glass=mix(vec3(0.05,0.08,0.11),vC*0.45,0.55)*(0.85+0.3*r);
  base=mix(vC,glass,gw);refl=gw*(0.55+0.15*r);spec=gw*0.6;gloss=220.0;
  float lit=step(0.62,h21(id*1.7+3.1+vC.b*11.0));lit=mix(lit,0.3,far);
  emit=vec3(1.0,0.78,0.46)*lit*gw*uNight*0.85*(0.6+0.4*r);
 }else if(m==4||m==15){ /* punched windows; 15 = brick */
  float n=noise(vW.xz*3.0+vW.y*3.0);base*=0.94+0.12*n*nearK;
  if(m==15){vec2 b=vec2(uv.x/0.42,uv.y/0.16);b.x+=0.5*mod(floor(b.y),2.0);float mort=max(1.0-cells(b.x,0.04,0.96),1.0-cells(b.y,0.10,0.90));base*=0.92+0.2*h21(floor(b))*nearK;base=mix(base,vec3(0.72,0.68,0.62),mort*0.55);}
  float bay=3.2,fh=3.5;vec2 g=vec2(uv.x/bay,uv.y/fh);float up=step(3.5,uv.y);
  float fr=cells(g.x,0.22,0.78)*cells(g.y,0.22,0.84);
  float gs=cells(g.x,0.26,0.74)*cells(g.y,0.27,0.80);
  float mull=1.0-(1.0-cells(g.x,0.49,0.51))*cells(g.y,0.56,0.59)*0.0-cells(g.x,0.488,0.512);
  if(up<0.5){fr=cells(g.x,0.10,0.90)*band(uv.y,0.55,2.9);gs=cells(g.x,0.14,0.86)*band(uv.y,0.68,2.75);}
  float sill=cells(g.x,0.18,0.82)*cells(g.y,0.17,0.22)*up;
  base=mix(base,vec3(0.86,0.83,0.77),fr);base=mix(base,base*0.55,sill);
  base*=1.0-0.35*band(uv.y,3.35,3.6);
  float r=h21(floor(g)+vC.gb*19.0);
  vec3 glass=vec3(0.07,0.11,0.15)*(0.8+0.5*r);float gm=gs*clamp(mull,0.0,1.0);
  base=mix(base,glass,gm);refl=gm*0.42;spec=max(spec,gm*0.5);gloss=mix(gloss,180.0,gm);
  float lit=step(0.66,h21(floor(g)*1.3+vC.rg*7.0));lit=mix(lit,0.3,smoothstep(0.25,0.7,fwidth(g.x)));
  emit=vec3(1.0,0.74,0.40)*lit*gm*uNight*0.9;
  base*=mix(0.62,1.0,smoothstep(0.0,0.5,uv.y));
 }else if(m==5){float n=noise(vW.xz*0.35),n2=noise(vW.xz*3.0);base*=0.82+0.3*n+0.2*(n2-0.5)*nearK;spec=0.0;}
 else if(m==6){refl=0.22;spec=0.9;gloss=260.0;}
 else if(m==7){refl=uAlpha<0.9?0.22:0.6;spec=1.0;gloss=400.0;alpha=uAlpha;}
 else if(m==8){emit=base*1.15;base*=0.2;}
 else if(m==18){emit=base*(0.12+1.6*uNight);base*=0.5;}
 else if(m==9){refl=0.35;spec=0.6;gloss=90.0;}
 else if(m==10){spec=0.05;}
 else if(m==11){
  vec2 p=vW.xz;float t=uTime;
  vec2 g=vec2(noise(p*0.14+vec2(t*0.25,0))+noise(p*0.45-vec2(0,t*0.6))*0.5,noise(p*0.14+vec2(7.3,t*0.22))+noise(p*0.45+vec2(t*0.5,3.1))*0.5)-0.75;
  N=normalize(vec3(g.x*0.22*(0.35+nearK),1.0,g.y*0.22*(0.35+nearK)));base=vec3(0.02,0.13,0.17);refl=0.75;spec=1.6;gloss=300.0;}
 else if(m==12){float n=noise(vW.xz*0.11),n2=noise(vW.xz*0.9);base*=0.82+0.28*n+0.18*(n2-0.5)*nearK;spec=0.0;}
 else if(m==13){base*=0.85+0.3*noise(vW.xz*2.2+vW.y*2.7)*nearK+0.1;spec=0.02;}
 else if(m==14){float s=noise(vec2((vW.x+vW.z)*1.2,vW.y*14.0+(vW.x-vW.z)*7.0));base*=0.82+0.3*s;float pl=1.0-cells(vW.x/0.45,0.03,0.97);base*=1.0-0.3*pl*step(0.9,N.y);spec=0.15;gloss=40.0;}
 else if(m==16){float r=1.0-cells(vW.y/0.28,0.0,0.82);float c=cells((vW.x+vW.z)/0.35,0.0,0.9);base*=(1.0-0.3*r)*(0.9+0.1*c)*(0.9+0.2*noise(vW.xz*1.7));spec=0.12;}
 else if(m==20){vec4 t=texture(uAtlas,uv);base=t.rgb;emit=t.rgb*(vIn>0.5?0.25:0.05+0.75*uNight);}
 else if(m==22){spec=0.08;gloss=20.0;}
 else if(m==23){o=vec4(vC,0.28*(1.0-smoothstep(10.0,90.0,vUV.y)*0.8));return;}
 vec3 alb=lin(base);
 vec3 col;
 float ndl=max(dot(N,uSun),0.0);
 if(vIn>0.5){
  float key=max(dot(N,normalize(vec3(0.35,0.8,0.5))),0.0);
  vec3 light=vec3(0.36,0.33,0.30)+vec3(0.55,0.47,0.36)*key+vec3(0.10,0.11,0.14)*max(N.x,0.0);
  col=alb*light*1.15+lin(vec3(1.0,0.9,0.75))*spec*0.25*pow(max(dot(N,normalize(V+vec3(0.2,0.9,0.3))),0.0),gloss);
 }else{
  float sh=1.0;
  if(ndl>0.0&&uNight<0.99){
   float d=length(vW.xz-uFocus.xz);
   if(d<uR0*0.92)sh=shadowAt(uS0,uL0,vW+N*0.07,0.0006);
   else if(d<uR1*0.95)sh=shadowAt(uS1,uL1,vW+N*0.45,0.0012);
  }
  vec3 amb=mix(uAmbGnd,uAmbSky,N.y*0.5+0.5);
  float wrap=(m==13)?0.25:0.0;
  float dif=(m==13)?max((dot(N,uSun)+wrap)/(1.0+wrap),0.0):ndl;
  col=alb*(amb+uSunLight*dif*sh);
  vec3 H=normalize(uSun+V);col+=uSunLight*spec*sh*pow(max(dot(N,H),0.0),gloss)*step(0.0,dot(N,uSun));
  if(uNight>0.01){
   vec3 add=vec3(0.0);
   for(int i=0;i<8;i++){vec3 L=uLamps[i]-vW;float d2=dot(L,L);if(d2<600.0){float a=max(1.0-d2/600.0,0.0);add+=vec3(1.0,0.72,0.40)*a*a*max(dot(N,L/sqrt(d2)),0.0)*4.0;}}
   if(uHead>0.5){vec3 L=vW-uHeadP;float d=length(L);if(d<55.0){vec3 l=L/d;float cone=smoothstep(0.82,0.97,dot(l,uHeadD));add+=vec3(1.0,0.93,0.8)*cone*max(dot(N,-l),0.0)*2.8*(1.0-d/55.0);}}
   col+=alb*add*uNight;
  }
 }
 if(refl>0.0){
  vec3 R=reflect(-V,N);float f=0.06+0.94*pow(1.0-max(dot(N,V),0.0),4.0);
  vec3 env=skyCol(vec3(R.x,abs(R.y),R.z));
  if(m!=11){float sk=smoothstep(-0.02,0.28,R.y+0.06*noise(vec2(atan(R.z,R.x)*9.0,1.0)));env=mix(mix(uAmbGnd,uHorizon*0.3,0.4),env,sk);}
  if(vIn>0.5)env=vec3(0.25,0.2,0.16);
  float k=clamp(refl*(0.35+f),0.0,1.0);col=mix(col,env,k*(m==6?0.7:1.0));if(m==7)alpha=clamp(alpha+f*0.6,0.0,1.0);
 }
 col+=lin(emit)*1.3;
 float fog=(1.0-exp(-max(dist-60.0,0.0)*uFog))*(1.0-0.55*smoothstep(20.0,320.0,vW.y));
 if(vIn>0.5)fog=0.0;
 col=mix(col,skyCol(normalize(vec3(-V.x,max(-V.y,0.0)*0.4+0.02,-V.z))),clamp(fog,0.0,1.0));
 col*=1.02;col=(col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14);
 o=vec4(pow(clamp(col,0.0,1.0),vec3(1.0/2.2)),alpha);
}`;
const SKY_VS=`#version 300 es
out vec2 p;void main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.0-1.0;p=v;gl_Position=vec4(v,0.9999999,1.0);}`;
const SKY_FS=`#version 300 es
precision highp float;in vec2 p;out vec4 o;uniform mat4 uInv;uniform vec3 uCam;
`+SKY_GLSL+`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.0,a=0.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+1.7;a*=0.5;}return s;}
void main(){
 vec4 w=uInv*vec4(p,1.0,1.0);vec3 d=normalize(w.xyz/w.w-uCam);
 vec3 c=skyCol(d);
 float sd=dot(d,uSun);
 c+=uSunCol*smoothstep(0.9994,0.9997,sd)*6.0*(1.0-uNight);
 c+=vec3(0.75,0.8,0.95)*smoothstep(0.9995,0.9997,dot(d,normalize(vec3(-0.4,0.55,-0.5))))*uNight;
 if(d.y>0.0){
  vec2 q=d.xz/(d.y+0.12)*1.4+vec2(uTime*0.006,0.0);
  float n=fbm(q);float cl=smoothstep(0.5,0.78,n)*smoothstep(0.0,0.12,d.y);
  vec3 cc=mix(uHorizon*1.05+uSunCol*0.25*(1.0-uNight),vec3(1.0)*(1.0-uNight*0.93),smoothstep(0.55,0.9,n)*0.6);
  c=mix(c,cc,cl*0.85);
  vec2 sp=d.xz/(d.y+0.6)*220.0;float st=step(0.996,h21(floor(sp)))*smoothstep(0.45,0.1,length(fract(sp)-0.5));
  c+=vec3(st)*uNight*(1.0-cl)*smoothstep(0.02,0.2,d.y);
 }
 c=(c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14);
 o=vec4(pow(clamp(c,0.0,1.0),vec3(1.0/2.2)),1.0);}`;
const DEPTH_FS=`#version 300 es
precision mediump float;void main(){}`;

function program(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);const name=a.name.replace('[0]','');u[name]=gl.getUniformLocation(p,a.name)}return{p,u}}

function createMesh(mb){
 if(!mb.n)return null;
 const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(mb.buf,0,mb.n*36),gl.STATIC_DRAW);
 const ib=gl.createBuffer();const m={vb,ib,count:mb.idx.length,min:mb.min.slice(),max:mb.max.slice()};
 m.vao=makeVAO(m,null);
 gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(mb.idx),gl.STATIC_DRAW);gl.bindVertexArray(null);
 return m}
function makeVAO(m,inst){
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,36,12);
 gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,36,24);
 gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,36,32);
 if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,inst);for(let i=0;i<5;i++){gl.enableVertexAttribArray(4+i);gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(4+i,1)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib)}
 gl.bindVertexArray(null);return vao}
function setModel(mat,tint){
 gl.vertexAttrib4f(4,mat[0],mat[1],mat[2],mat[3]);gl.vertexAttrib4f(5,mat[4],mat[5],mat[6],mat[7]);gl.vertexAttrib4f(6,mat[8],mat[9],mat[10],mat[11]);gl.vertexAttrib4f(7,mat[12],mat[13],mat[14],mat[15]);
 if(tint)gl.vertexAttrib4f(8,tint[0],tint[1],tint[2],tint.length>3?tint[3]:1);else gl.vertexAttrib4f(8,1,1,1,1)}
function drawMesh(m){gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0)}
/* growable instanced batch */
class Batch{
 constructor(mesh,cap=64){this.mesh=mesh;this.data=new Float32Array(cap*20);this.n=0;this.buf=gl.createBuffer();this.vao=makeVAO(mesh,this.buf)}
 add(m,r,g,b,a=1){if((this.n+1)*20>this.data.length){const d=new Float32Array(this.data.length*2);d.set(this.data);this.data=d}const o=this.n*20;this.data.set(m,o);this.data[o+16]=r;this.data[o+17]=g;this.data[o+18]=b;this.data[o+19]=a;this.n++}
 upload(usage=gl.DYNAMIC_DRAW){gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,this.data.subarray(0,this.n*20),usage)}
 draw(){if(!this.n)return;gl.bindVertexArray(this.vao);gl.drawElementsInstanced(gl.TRIANGLES,this.mesh.count,gl.UNSIGNED_INT,0,this.n)}
}
function shadowTarget(size){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{t,f,size}}

/* sign atlas: 4 x 16 cells of 256x64 */
const atlasCanvas=document.createElement('canvas');atlasCanvas.width=1024;atlasCanvas.height=2048;
const actx=atlasCanvas.getContext('2d');actx.fillStyle='#333';actx.fillRect(0,0,1024,2048);
let atlasN=0;const atlasMap=new Map();
function signUV(text,bg='#14233b',fg='#ffe7b0'){
 const key=text+bg;if(atlasMap.has(key))return atlasMap.get(key);
 const i=atlasN++,x=(i%4)*256,y=Math.floor(i/4)*64;actx.fillStyle=bg;actx.fillRect(x,y,256,64);actx.strokeStyle=fg;actx.lineWidth=2;actx.strokeRect(x+5,y+5,246,54);
 let size=34;actx.font=`600 ${size}px Georgia, serif`;while(actx.measureText(text).width>228&&size>14){size-=2;actx.font=`600 ${size}px Georgia, serif`}
 actx.fillStyle=fg;actx.textAlign='center';actx.textBaseline='middle';actx.fillText(text,x+128,y+34);
 const r=[(x+1)/1024,(y+1)/2048,(x+255)/1024,(y+63)/2048];atlasMap.set(key,r);return r}
/* textured board facing local +z */
function signBoard(mb,x,y,z,w,h,text,bg,fg){const[u0,v0,u1,v1]=signUV(text,bg,fg);const m=mb.m,r=mb.r,g=mb.g,b=mb.b;mb.col(0xffffff,MAT.SIGN|(m&INSIDE));
 mb.face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],[[u0,v1],[u1,v1],[u1,v0],[u0,v0]]);mb.r=r;mb.g=g;mb.b=b;mb.m=m}

/* ================= world data ================= */
const CH=200;
const chunks=new Map();
function chunk(x,z){const i=Math.floor(x/CH),j=Math.floor(z/CH),k=i+','+j;let c=chunks.get(k);if(!c){c={i,j,cx:(i+.5)*CH,cz:(j+.5)*CH,main:new MB(),detail:new MB(),glass:new MB(),inst:{}};chunks.set(k,c)}return c}
const HS=20,colGrid=new Map(),platforms=[],lampPts=[],places=[],mapShapes=[],rooms=[],interacts=[],parkSpots=[],npcSpots={};
function addCol(c,x0,z0,x1,z1){for(let i=Math.floor(x0/HS);i<=Math.floor(x1/HS);i++)for(let j=Math.floor(z0/HS);j<=Math.floor(z1/HS);j++){const k=i*10000+j;let a=colGrid.get(k);if(!a)colGrid.set(k,a=[]);a.push(c)}}
function addBox(x0,z0,x1,z1,y0=-5,y1=500){addCol({box:1,x0,z0,x1,z1,y0,y1},x0,z0,x1,z1)}
function addCircle(x,z,r,y0=-5,y1=500){addCol({box:0,x,z,r,y0,y1},x-r,z-r,x+r,z+r)}
/* push a circle (x,z,r) out of static colliders; returns {x,z,nx,nz,hit} */
function collide(x,z,r,y){let hit=false,nx=0,nz=0;
 for(let i=Math.floor((x-r)/HS);i<=Math.floor((x+r)/HS);i++)for(let j=Math.floor((z-r)/HS);j<=Math.floor((z+r)/HS);j++){
  const a=colGrid.get(i*10000+j);if(!a)continue;
  for(const c of a){if(y<c.y0-1.5||y>c.y1)continue;
   if(c.box){const px=clamp(x,c.x0,c.x1),pz=clamp(z,c.z0,c.z1);let dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);
    if(d>=r)continue;
    if(d<1e-5){const l=x-c.x0,R=c.x1-x,t=z-c.z0,b=c.z1-z,m=Math.min(l,R,t,b);if(m===l){dx=-1;dz=0;x=c.x0-r}else if(m===R){dx=1;dz=0;x=c.x1+r}else if(m===t){dx=0;dz=-1;z=c.z0-r}else{dx=0;dz=1;z=c.z1+r}}
    else{dx/=d;dz/=d;x=px+dx*r;z=pz+dz*r}
    hit=true;nx=dx;nz=dz}
   else{let dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz),m=r+c.r;if(d>=m||d<1e-5)continue;dx/=d;dz/=d;x=c.x+dx*m;z=c.z+dz*m;hit=true;nx=dx;nz=dz}
  }}
 return{x,z,nx,nz,hit}}

/* ---------- mountain road ---------- */
const CTRL=[[0,0,-806],[0,0,-885],[30,6,-960],[170,22,-1010],[300,42,-1090],[250,60,-1185],[80,72,-1195],[-120,88,-1150],[-290,104,-1215],[-300,122,-1340],[-160,138,-1380],[40,152,-1385],[185,168,-1470],[100,184,-1565],[-60,196,-1575],[-135,200,-1625]];
const ROADS=[];
function mkRoad(C){const S=[],P=[C[0],...C,C[C.length-1]];
 for(let i=1;i<P.length-2;i++){const[a,b,c,d]=[P[i-1],P[i],P[i+1],P[i+2]],n=Math.ceil(Math.hypot(c[0]-b[0],c[2]-b[2])/4);
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t,p=[0,1,2].map(e=>.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t2+(-a[e]+3*b[e]-3*c[e]+d[e])*t3));S.push({x:p[0],y:Math.max(0,p[1]),z:p[2]})}}
 let s=0;for(let i=0;i<S.length;i++){if(i)s+=Math.hypot(S[i].x-S[i-1].x,S[i].z-S[i-1].z);S[i].s=s}
 const g=new Map(),bb=[1e9,1e9,-1e9,-1e9];S.forEach((p,i)=>{const k=Math.floor(p.x/100)*10000+Math.floor(p.z/100);let a=g.get(k);if(!a)g.set(k,a=[]);a.push(i);bb[0]=Math.min(bb[0],p.x);bb[1]=Math.min(bb[1],p.z);bb[2]=Math.max(bb[2],p.x);bb[3]=Math.max(bb[3],p.z)});
 const r={S,g,bb};ROADS.push(r);return r}
const roadS=mkRoad(CTRL).S;
function nearRoad(x,z,from=0){let best=1e9,bi=-1,br=null,sw=0,sy=0;const I=Math.floor(x/100),J=Math.floor(z/100);
 for(let q=from;q<ROADS.length;q++){const r=ROADS[q],b=r.bb;if(x<b[0]-110||x>b[2]+110||z<b[1]-110||z>b[3]+110)continue;
  for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++){const a=r.g.get(i*10000+j);if(!a)continue;for(const n of a){const p=r.S[n],d2=(p.x-x)**2+(p.z-z)**2;if(d2<best){best=d2;bi=n;br=r}const w=1/(d2*d2*d2+4000);sw+=w;sy+=w*p.y}}}
 return bi<0?null:{d:Math.sqrt(best),i:bi,r:br,y:sy/sw}}
function roadHeight(x,z){const n=nearRoad(x,z);if(!n||n.d>9)return null;const S=n.r.S,a=S[n.i];
 let best=null,bd=1e9;for(const j of[n.i-1,n.i+1]){const b=S[j];if(!b)continue;const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);if(d<bd){bd=d;best=lerp(a.y,b.y,t)}}
 return bd<6.8?best:null}

/* ---------- towns & highways ---------- */
const AP={x0:1060,x1:1830,z0:200,z1:410},inAP=(x,z)=>x>=AP.x0&&x<=AP.x1&&z>=AP.z0&&z<=AP.z1;
const TOWNS=[
 {n:'Port Calder',x:-3500,z:420,W:300,th:'port',seed:11,c:'#8c8c92'},
 {n:'Stonebridge',x:-2900,z:-1750,W:300,th:'old',seed:12,c:'#b59a80'},
 {n:'Skyreach',x:3800,z:-450,W:300,th:'sky',seed:13,c:'#6b7a9a'},
 {n:'Sunhaven',x:2400,z:450,W:300,th:'beach',seed:14,c:'#f0d9a0'},
 {n:'Willowmere',x:-5300,z:-250,W:200,th:'farm',seed:15,c:'#a6c35e'},
 {n:'Pinecrest',x:5400,z:-1900,W:200,th:'pine',seed:16,c:'#3f7a4a'}];
const TW=Object.fromEntries(TOWNS.map(t=>[t.n,t]));
const gate=(n,d)=>{const t=TW[n];return d==='E'?[t.x+t.W,0,t.z]:d==='W'?[t.x-t.W,0,t.z]:d==='N'?[t.x,0,t.z-t.W]:[t.x,0,t.z+t.W]};
const gout=(n,d,k=150)=>{const g=gate(n,d);return d==='E'?[g[0]+k,0,g[2]]:d==='W'?[g[0]-k,0,g[2]]:d==='N'?[g[0],0,g[2]-k]:[g[0],0,g[2]+k]};
[ [[-810,0,0],[-1500,6,60],[-2300,10,300],gout('Port Calder','E'),gate('Port Calder','E')],
  [[-700,0,-810],[-700,0,-950],[-1300,12,-1250],[-2000,16,-1620],gout('Stonebridge','E'),gate('Stonebridge','E')],
  [gate('Port Calder','N'),gout('Port Calder','N'),[-3400,10,-700],[-3050,8,-1150],gout('Stonebridge','S'),gate('Stonebridge','S')],
  [[810,0,0],[1600,8,-40],[2500,14,-300],gout('Skyreach','W'),gate('Skyreach','W')],
  [[1000,0,829],[1400,4,760],[1800,8,560],gout('Sunhaven','W'),gate('Sunhaven','W')],
  [gate('Sunhaven','N'),gout('Sunhaven','N'),[2900,8,20],[3500,10,60],[3800,0,40],gate('Skyreach','S')],
  [gate('Port Calder','W'),gout('Port Calder','W'),[-4400,12,300],[-4800,10,-100],gout('Willowmere','E'),gate('Willowmere','E')],
  [gate('Skyreach','N'),gout('Skyreach','N'),[4300,14,-1100],[5000,18,-1500],gout('Pinecrest','S'),gate('Pinecrest','S')]
].forEach(mkRoad);
const inT=(x,z,m=0)=>TOWNS.some(t=>Math.abs(x-t.x)<t.W+m&&Math.abs(z-t.z)<t.W+m);

/* ---------- terrain ---------- */
const TS=15,TX0=-6000,TZ0=-3000,TNX=801,TNZ=281;
const TH=new Float32Array(TNX*TNZ);
const PADS=[{x:-150,z:-1650,r:48,y:200},{x:-347,z:-1290,r:22,y:0,late:1}];
for(const t of TOWNS)PADS.push({x:t.x,z:t.z,r:t.W*1.42,y:0});
for(let x=1080;x<=1840;x+=100)PADS.push({x,z:305,r:105,y:0});
PADS[1].y=roadS.reduce((b,p)=>Math.hypot(p.x+347,p.z+1290)<Math.hypot(b.x+347,b.z+1290)?p:b).y;
function naturalH(x,z){
 const dx=Math.max(Math.abs(x)-850,0),dz=Math.max(-850-z,0),d=Math.hypot(dx,dz);
 let h=-.25;
 if(d>0){const m=smooth(0,420,d);h+=m*(40+250*ridged(x*.0024+11,z*.0024+5))+smooth(10,120,d)*(fbm(x*.012,z*.012)*18-6)}
 if(d>0){let dm=1e9;for(const t of TOWNS)dm=Math.min(dm,Math.hypot(x-t.x,z-t.z)-t.W*1.45);const n=nearRoad(x,z,1);if(n)dm=Math.min(dm,n.d);const f=smooth(160,700,dm);if(f<1)h=lerp(2+fbm(x*.005+9,z*.005)*16,h,f)}
 h+=smooth(5750,6000,Math.abs(x))*450+smooth(-2700,-3000,z)*450;
 if(z>850){const coast=smooth(850,875,z);h=h*(1-smooth(820,1050,z))-8*coast*(1-clamp(h/40,0,1))}
 if(x<-400&&z>808&&d<1)h=lerp(.05,-7,smooth(815,915,z));
 return h}
function computeTerrain(){
 for(let j=0;j<TNZ;j++)for(let i=0;i<TNX;i++){const x=TX0+i*TS,z=TZ0+j*TS;let h=naturalH(x,z);
  for(const p of PADS){if(p.late)continue;const d=Math.hypot(x-p.x,z-p.z);if(d<p.r+80)h=lerp(p.y-.4,h,smooth(p.r+6,p.r+80,d))}
  if(!(Math.abs(x)<815&&Math.abs(z)<815)){const n=nearRoad(x,z);if(n&&n.d<85)h=lerp(n.y-.45,h,smooth(19,85,n.d))}
  for(const p of PADS){if(!p.late)continue;const d=Math.hypot(x-p.x,z-p.z);if(d<p.r+24)h=lerp(p.y-.4,h,smooth(p.r,p.r+24,d))}
  TH[j*TNX+i]=h}}
function terrainH(x,z){const fx=clamp((x-TX0)/TS,0,TNX-1.001),fz=clamp((z-TZ0)/TS,0,TNZ-1.001),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,k=j*TNX+i;
 const a=TH[k],b=TH[k+1],c=TH[k+TNX+1],d=TH[k+TNX];return u>v?a+(b-a)*u+(c-b)*v:a+(c-d)*u+(d-a)*v}
const terrainChunks=[];
function buildTerrain(){
 const C=40;for(let cj=0;cj<TNZ-1;cj+=C)for(let ci=0;ci<TNX-1;ci+=C){const mb=new MB();const map=new Map();
  const vert=(i,j)=>{const k=j*TNX+i;let v=map.get(k);if(v!==undefined)return v;const x=TX0+i*TS,z=TZ0+j*TS,h=TH[k];
   const hx=(TH[k+(i<TNX-1?1:0)]-TH[k-(i>0?1:0)])/(2*TS),hz=(TH[k+(j<TNZ-1?TNX:0)]-TH[k-(j>0?TNX:0)])/(2*TS),l=Math.hypot(hx,1,hz),ny=1/l;
   const n=fbm(x*.02,z*.02);let c=[lerp(.30,.42,n),lerp(.46,.55,n),lerp(.22,.25,n)];
   const mix=(t,o)=>{c=c.map((q,e)=>lerp(q,o[e],t))};
   mix(smooth(25,90,h),[.21,.34,.2]);mix(smooth(130,200,h+n*40),[.44,.4,.32]);mix(smooth(.86,.68,ny),[.45,.42,.39]);mix(smooth(232,265,h+n*30)*smooth(.55,.8,ny),[.93,.95,.99]);
   if(z>808&&h<1.5){const t=smooth(808,825,z);mix(x<-400?t:smooth(1,-2,h),[.82,.73,.52])}
   mb.col(c,MAT.TERRAIN);v=mb.v(x,h,z,-hx/l,ny,-hz/l);map.set(k,v);return v};
  for(let j=cj;j<Math.min(cj+C,TNZ-1);j++)for(let i=ci;i<Math.min(ci+C,TNX-1);i++){
   const x=TX0+i*TS,z=TZ0+j*TS;if(x>=-800&&x+TS<=800&&z>=-800&&z+TS<=800)continue;
   const a=vert(i,j),b=vert(i+1,j),c=vert(i+1,j+1),d=vert(i,j+1);mb.tri(a,c,b);mb.tri(a,d,c)}
  if(mb.n)terrainChunks.push(mb)}}
function onPaved(x,z){return(Math.abs(x)<=808&&Math.abs(z)<=808)||(z>808&&z<=850&&x>-400&&x<1000)}
function baseH(x,z){
 if(inAP(x,z))return .12;
 if(onPaved(x,z)){if(Math.abs(x)<=807&&Math.abs(z)<=807){const fx=((x+800)%100+100)%100,fz=((z+800)%100+100)%100;if(Math.min(fx,100-fx)<7||Math.min(fz,100-fz)<7)return 0}return .12}
 for(const t of TOWNS)if(Math.abs(x-t.x)<=t.W&&Math.abs(z-t.z)<=t.W)return .12;
 {const r=roadHeight(x,z);if(r!==null)return r}
 return terrainH(x,z)}
function ground(x,z,y=1e9){let h=baseH(x,z);for(const p of platforms)if(x>=p.x0&&x<=p.x1&&z>=p.z0&&z<=p.z1&&p.y<=y+.8&&p.y>h)h=p.y;return h}

/* ---------- instanced props ---------- */
function prop(type,x,y,z,yaw=0,s=1,tint=[1,1,1]){const c=chunk(x,z);(c.inst[type]||(c.inst[type]=[])).push([x,y,z,yaw,s,tint[0],tint[1],tint[2]])}
function makePropMeshes(){
 const R=rng(5),out={};const mk=(n,f)=>{const m=new MB();f(m);out[n]=createMesh(m)};
 mk('tree',m=>{m.col(0x6b4a33,MAT.MATTE).cyl(0,0,0,.24,.16,2.6,9,false);m.rod([0,2,0],[.8,3.3,.2],.09);m.rod([0,2.1,0],[-.7,3.4,-.3],.09);m.col(0xffffff,MAT.FOLIAGE);
  for(const[x,y,z,r]of[[0,4.2,0,1.75],[1.15,3.6,.35,1.15],[-1.1,3.75,-.3,1.2],[.1,3.7,1.1,1.05],[-.2,3.9,-1.15,1.1],[.25,5.2,.1,1.05]]){m.col(0xffffff);m.sphere(x,y,z,r,r*.85,r,11,8)}});
 mk('treeLo',m=>{m.col(0x6b4a33,MAT.MATTE).cyl(0,0,0,.22,.18,3,5,false);m.col(0xffffff,MAT.FOLIAGE).sphere(0,4.2,0,2,1.8,2,7,5)});
 mk('pine',m=>{m.col(0x59402c,MAT.MATTE).cyl(0,0,0,.28,.18,1.8,7,false);m.col(0xffffff,MAT.FOLIAGE);
  for(let i=0;i<4;i++){const y=1.2+i*1.35,r=2.3-i*.45;m.lathe(0,y,0,[[r*.35,.25],[r,0],[r*.55,.9],[.02,2.3]],11)}});
 mk('pineLo',m=>{m.col(0xffffff,MAT.FOLIAGE).lathe(0,1,0,[[2.2,0],[1,3],[.02,6.8]],5)});
 mk('palm',m=>{m.col(0x8a6a48,MAT.MATTE);let p=[0,0,0];for(let i=1;i<=6;i++){const q=[i*i*.035,i*1.05,0];m.rod(p,q,.24-i*.018,8);p=q}
  m.col(0xffffff,MAT.FOLIAGE);for(let k=0;k<8;k++){const a=k/8*TAU,c=Math.cos(a),s=Math.sin(a);let prev=null;for(let i=0;i<=7;i++){const t=i/7,r=t*3.4,y=p[1]+Math.sin(t*2.4)*1-t*t*1.3,w=Math.sin(Math.PI*Math.min(.95,t*.9+.05))*.55;
    const l=[p[0]+c*r-s*w,y-.12,p[2]+s*r+c*w],mid=[p[0]+c*r,y+.05,p[2]+s*r],rt=[p[0]+c*r+s*w,y-.12,p[2]+s*r-c*w];if(prev){m.face(prev[0],prev[1],mid,l);m.face(prev[1],prev[2],rt,mid)}prev=[l,mid,rt]}}
  m.col(0x6e5334,MAT.MATTE).sphere(p[0],p[1]-.15,0,.38)});
 mk('bush',m=>{m.col(0xffffff,MAT.FOLIAGE);m.sphere(0,.45,0,.7,.55,.7,10,7);m.sphere(.5,.32,.2,.45,.4,.45,8,6);m.sphere(-.45,.35,-.25,.5,.42,.5,8,6)});
 mk('flowers',m=>{m.col(0x3d6b34,MAT.MATTE).sphere(0,.08,0,.55,.14,.55,10,5);m.col(0xffffff,MAT.TINT);for(let i=0;i<14;i++){const a=R()*TAU,r=Math.sqrt(R())*.45;m.sphere(Math.cos(a)*r,.22+R()*.07,Math.sin(a)*r,.07,.06,.07,6,4)}});
 mk('rock',m=>{m.col(0x8a857c,MAT.TERRAIN);m.sphere(0,.3,0,1,.7,.85,9,6);m.sphere(.55,.2,.35,.55,.45,.6,8,5)});
 /* lamp arm points to local +z */
 mk('lamp',m=>{m.col(0x2c3138,MAT.METAL).cyl(0,0,0,.16,.11,.5,10);m.cyl(0,.5,0,.085,.065,5.1,8,false);
  let p=[0,5.6,0];for(let i=1;i<=5;i++){const a=i/5*Math.PI/2,q=[0,5.6+Math.sin(a)*.55,(1-Math.cos(a))*1.2];m.rod(p,q,.06);p=q}
  m.col(0x2c3138,MAT.METAL).sphere(0,6.12,1.4,.26,.14,.42,10,6);m.col(0xffdfa8,MAT.LAMP).sphere(0,6.05,1.42,.17,.09,.3,9,5)});
 mk('bench',m=>{m.col(0x8a5a36,MAT.WOOD);for(let i=0;i<3;i++)m.rbox(0,.48,-.2+i*.19,1.7,.06,.15,.025,1);for(let i=0;i<2;i++)m.rbox(0,.72+i*.19,-.32-i*.03,1.7,.14,.05,.02,1);
  m.col(0x23262b,MAT.METAL);for(const x of[-.75,.75]){m.rod([x,0,.2],[x,.45,.2],.035);m.rod([x,0,-.25],[x,.98,-.36],.035);m.rod([x,.45,.24],[x,.45,-.25],.035)}});
 mk('hydrant',m=>{m.col(0xc43b2e,MAT.PAINT===6?MAT.METAL:0).lathe(0,0,0,[[.001,0],[.2,0],[.2,.08],[.13,.1],[.13,.5],[.17,.52],[.17,.6],[.11,.72],[.001,.8]],12);m.rod([-.22,.38,0],[.22,.38,0],.07)});
 mk('bin',m=>{m.col(0x35584a,MAT.METAL).lathe(0,0,0,[[.001,0],[.24,0],[.3,.85],[.33,.87],[.33,.95],[.2,1.05],[.001,1.08]],12)});
 mk('signal',m=>{m.col(0x2b2f35,MAT.METAL).cyl(0,0,0,.12,.09,4.6,8,false);m.rbox(0,4.95,0,.4,1.05,.4,.12,2)});
 mk('umbrella',m=>{m.col(0xe8e4da,MAT.METAL).cyl(0,0,0,.04,.04,2.3,6);m.col(0xffffff,MAT.TINT).lathe(0,1.95,0,[[1.45,0],[1,.3],[.02,.52]],16);m.col(0xd9d2c3,MAT.MATTE).cyl(0,.72,0,.55,.55,.05,14);
  m.col(0x4a4f57,MAT.METAL);for(const a of[0,2.1,4.2]){const x=Math.cos(a),z=Math.sin(a);m.rbox(x*1,.46,z*1,.45,.07,.45,.03,1);m.rod([x,0,z],[x,.46,z],.04)}});
 return out}

/* ---------- landscape dressing ---------- */
const GREENS=[[.33,.55,.25],[.40,.58,.22],[.26,.48,.28],[.46,.56,.22],[.30,.52,.22]];
const PINES=[[.14,.33,.22],[.18,.38,.22],[.12,.29,.24],[.22,.40,.2]];
const BLOSSOM=[[.86,.55,.64],[.88,.66,.3],[.75,.36,.24]];
function scatterNature(){
 const R=rng(99);let n=0;
 for(let t=0;t<260000&&n<26000;t++){const x=R.range(-5900,5900),z=R.range(-2900,800);if(Math.abs(x)<838&&z>-838)continue;if(inT(x,z,20))continue;
  const h=terrainH(x,z);if(h>225||(z>780&&h<1))continue;if(fbm(x*.008+3,z*.008)<.44&&R()<.85)continue;
  const sl=Math.abs(terrainH(x+5,z)-h)+Math.abs(terrainH(x,z+5)-h);if(sl>6.5)continue;
  const r=nearRoad(x,z);if(r&&r.d<15)continue;if(PADS.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+4))continue;
  const s=R.range(.75,1.6);prop('pine',x,h-.2,z,R()*TAU,s,R.pick(PINES));if(r&&r.d<40)addCircle(x,z,.4*s,h-3,h+8);n++}
 for(let t=0;t<5000;t++){const x=R.range(-5900,5900),z=R.range(-2900,700);if(Math.abs(x)<845&&z>-845)continue;if(inT(x,z,10))continue;const h=terrainH(x,z),r=nearRoad(x,z);if(r&&r.d<14)continue;if(PADS.some(p=>Math.hypot(x-p.x,z-p.z)<p.r))continue;prop('rock',x,h-.2,z,R()*TAU,R.range(.6,h>100?4:2))}
}
function buildMountainRoad(roadS=ROADS[0].S,hwy=0){
 const HW=6.6;
 for(let i=0;i<roadS.length-1;i++){const a=roadS[i],b=roadS[i+1];if(!hwy&&a.z>-806.5&&b.z>-806.5)continue;
  const dir=(p,q)=>{const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1;return[-dz/l,dx/l]};
  const na=dir(roadS[Math.max(0,i-1)],b),nb=dir(a,roadS[Math.min(roadS.length-1,i+2)]);
  const c=chunk(a.x,a.z),m=c.main,L=b.s-a.s,v0=(a.s%68)+8;
  const P=(p,n,u,dy=0)=>[p.x+n[0]*u,p.y+.04+dy,p.z+n[1]*u];
  m.col(0x46484e,MAT.ROAD);m.face(P(a,na,-HW),P(a,na,HW),P(b,nb,HW),P(b,nb,-HW),[[-HW,v0],[HW,v0],[HW,v0+L],[-HW,v0+L]]);
  m.col(0x8c8174,MAT.MATTE);for(const s of[-1,1])m.face(P(a,na,s*HW),P(b,nb,s*HW),P(b,nb,s*(HW+1.3),-.8),P(a,na,s*(HW+1.3),-.8));
  for(const s of[-1,1]){const px=a.x+na[0]*s*24,pz=a.z+na[1]*s*24;if(naturalH(px,pz)<a.y-7&&a.y>8){const d=c.detail;d.col(0xc9ced4,MAT.METAL);
     const p0=P(a,na,s*7.4,.7),p1=P(b,nb,s*7.4,.7);d.rod(p0,p1,.09,5);d.rod([p0[0],p0[1]-1,p0[2]],p0,.07,5);addCircle(p0[0],p0[2],.45,a.y-2,a.y+3);addCircle((p0[0]+p1[0])/2,(p0[2]+p1[2])/2,.45,a.y-2,a.y+3)}}
 }
}

/* ---------- architecture helpers ---------- */
const GLASSC=[0x5f86a3,0x3f7478,0x8f7c62,0x385680,0x9db7c9,0x6d5f85,0x34685a,0xc2a36a,0x50606f];
const STONEC=[0xcbb99c,0xb98a6a,0xdad4c6,0x9e9189,0x8b97a0,0xe2cba2,0xc49a92,0xa3b09a];
const BRICKC=[0xa65643,0x8f4a3b,0xb9734e,0x7e5347,0xc08a62,0x9a6a58];
const ROOFC=[0x8d4334,0x53616e,0x6d4b3d,0x39464f,0x9a5a38,0x47614f];
const HOUSEC=[0xe9dfc9,0xc9d8de,0xe8c9b0,0xcfe0c5,0xe6e2da,0xf0d68f,0xd9c3da];
const AWNING=[0xb8402f,0x1f6a5c,0x274c7d,0xc98a1d,0x6d3458,0x2f2f35];
function gable(m,x,y,z,w,d,rise,alongX){const hw=w/2,hd=d/2;
 if(alongX){m.face([x-hw,y,z+hd],[x+hw,y,z+hd],[x+hw,y+rise,z],[x-hw,y+rise,z]);m.face([x+hw,y,z-hd],[x-hw,y,z-hd],[x-hw,y+rise,z],[x+hw,y+rise,z]);
  for(const s of[-1,1]){const a=m.v(x+s*hw,y,z-hd,s,0,0),b=m.v(x+s*hw,y,z+hd,s,0,0),c=m.v(x+s*hw,y+rise,z,s,0,0);m.tri(a,b,c)}}
 else{m.face([x+hw,y,z+hd],[x+hw,y,z-hd],[x,y+rise,z-hd],[x,y+rise,z+hd]);m.face([x-hw,y,z-hd],[x-hw,y,z+hd],[x,y+rise,z+hd],[x,y+rise,z-hd]);
  for(const s of[-1,1]){const a=m.v(x-hw,y,z+s*hd,0,0,s),b=m.v(x+hw,y,z+s*hd,0,0,s),c=m.v(x,y+rise,z+s*hd,0,0,s);m.tri(a,b,c)}}}
function roofClutter(c,x,z,w,d,y,R){const m=c.detail;
 for(let i=R.int(1,4);i>0;i--){m.col(0xb9bdc2,MAT.METAL).rbox(x+R.range(-w/2+2,w/2-2),y+.55,z+R.range(-d/2+2,d/2-2),R.range(1,2.6),R.range(.7,1.2),R.range(1,2.4),.2,2)}
 if(R()<.35){const tx=x+R.range(-w/4,w/4),tz=z+R.range(-d/4,d/4);m.col(0x3a3f45,MAT.METAL);for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])m.rod([tx+a*1.1,y,tz+b*1.1],[tx+a*.9,y+2.2,tz+b*.9],.09,5);
  c.main.col(0x8a5f3f,MAT.WOOD).cyl(tx,y+2.2,tz,1.6,1.6,2.8,16,true);c.main.col(0x50453c,MAT.ROOF).cyl(tx,y+5,tz,1.75,.05,1.2,16,false)}
}
function ledge(m,pts,y,h,out,col){let cx=0,cz=0;for(const p of pts){cx+=p[0]/pts.length;cz+=p[1]/pts.length}
 const big=pts.map(p=>{const dx=p[0]-cx,dz=p[1]-cz,l=Math.hypot(dx,dz)||1;return[p[0]+dx/l*out,p[1]+dz/l*out]});m.col(col,MAT.MATTE).prism(big,y,y+h,{})}

function tower(cx,cz,w,d,R,H){
 const c=chunk(cx,cz),m=c.main,glass=R.pick(GLASSC),trim=R.pick([0xd9dde2,0xb9c0c8,0x39424e,0xcbb793]),type=R.int(0,5);
 const podH=R.pick([7,10.5]);const pod=rrect(cx,cz,w,d,3.5,6);
 m.col(R.pick(STONEC),MAT.MASONRY).prism(pod,0,podH,{capCol:0x777b80,bay:3.2});ledge(m,pod,podH-.2,.7,.45,trim);ledge(c.detail,pod,3.55,.3,.55,trim);
 addBox(cx-w/2,cz-d/2,cx+w/2,cz+d/2,-5,H+4);mapShapes.push({x:cx,z:cz,w,d,c:'#8b93a6'});
 const sw=w*.74,sd=d*.74,r0=Math.min(sw,sd)/2;let top=H;
 if(type===0){const f=rrect(cx,cz,sw,sd*.8,r0*.45,7);m.col(glass,MAT.CURTAIN).prism(f,podH,H,{capCol:0x6a7076,bay:2.4});for(let y=podH+28.8;y<H-8;y+=28.8)ledge(m,f,y,.45,.35,trim);ledge(m,f,H,1.4,.3,trim);
  m.col(glass,MAT.CURTAIN).prism(rrect(cx,cz,sw*.6,sd*.45,4,5),H+1.4,H+10,{capCol:trim,bay:2.4});m.col(trim,MAT.METAL).cyl(cx,H+10,cz,.45,.08,18,8);top=H+28}
 else if(type===1){const f=ellipse(cx,cz,r0,r0,40);m.col(glass,MAT.CURTAIN).prism(f,podH,H,{capCol:trim,bay:2.4});for(let y=podH+18;y<H-6;y+=18)ledge(m,f,y,.35,.55,trim);ledge(m,f,H,1.8,.7,trim);
  m.col(trim,MAT.METAL).sphere(cx,H+1.8,cz,r0*.72,r0*.42,r0*.72,28,10,.5,1);m.col(trim,MAT.METAL).cyl(cx,H+1.8+r0*.4,cz,.3,.05,12,6)}
 else if(type===2){const f=rrect(cx,cz,r0*1.75,r0*1.75,r0*.4,6);m.col(glass,MAT.CURTAIN).prism(f,podH,H,{tw:R.pick([1.1,-1.35,1.6]),segY:48,capCol:trim,bay:2.4})}
 else if(type===3){const f=rrect(cx,cz,sw,sd,r0*.7,7);const t=m.col(glass,MAT.CURTAIN).prism(f,podH,H,{s1:.55,segY:8,capCol:trim,bay:2.4});ledge(m,t,H,2,.2,trim);m.col(trim,MAT.METAL).cyl(cx,H+2,cz,1.6,.05,28,10);top=H+30}
 else if(type===4){const st=R.pick(STONEC);let y=podH,k=1;for(const frac of[.55,.25,.14]){const h=(H-podH)*frac,f=rrect(cx,cz,sw*k,sd*k,1.6,3);m.col(st,MAT.MASONRY).prism(f,y,y+h,{capCol:0x70757b,v0:y-3.5,bay:3.2});ledge(m,f,y+h-.3,.9,.6,0xe8e0cf);y+=h;k*=.72}
  m.col(0x6fae9c,MAT.METAL).lathe(cx,y+.6,cz,[[sw*.24,0],[sw*.17,4],[sw*.09,6],[sw*.05,11],[.02,22]],20);top=y+22}
 else{const f=[];const lob=R.int(3,5),ph=R()*TAU;for(let i=0;i<48;i++){const a=i/48*TAU,r=r0*(1+.14*Math.sin(a*lob+ph));f.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r])}
  m.col(glass,MAT.CURTAIN).prism(f,podH,H,{capCol:trim,bay:2.4});for(let y=podH+3.6;y<H;y+=10.8)ledge(m,f,y,.22,.7,0xe9edf1);ledge(m,f,H,1.2,.8,0xe9edf1)}
 if(top<H+2)roofClutter(c,cx,cz,sw*.5,sd*.5,H,R);
}
function midrise(cx,cz,w,d,R,minH=14,maxH=44){
 const c=chunk(cx,cz),m=c.main;const floors=Math.floor(R.range(minH,maxH)/3.5),H=floors*3.5;const curtain=R()<.28,brick=!curtain&&R()<.35;
 const col=curtain?R.pick(GLASSC):brick?R.pick(BRICKC):R.pick(STONEC);const rad=R.pick([1.2,2.5,5,Math.min(w,d)*.3]);const f=rrect(cx,cz,w,d,rad,7);
 m.col(col,curtain?MAT.CURTAIN:brick?MAT.BRICK:MAT.MASONRY).prism(f,0,H,{capCol:0x6e7277,bay:curtain?2.4:3.2});
 const trim=R.pick([0xe7dfce,0xd2d6da,0x565d66,0xb9a887]);ledge(m,f,H-.3,1,.45,trim);ledge(c.detail,f,3.45,.35,.35,trim);if(R()<.5)for(let y=10.5;y<H-4;y+=7)ledge(c.detail,f,y,.16,.18,trim);
 addBox(cx-w/2,cz-d/2,cx+w/2,cz+d/2,-5,H+2);mapShapes.push({x:cx,z:cz,w,d,c:curtain?'#7d8ba3':'#a49a92'});
 const dm=c.detail;
 /* shop awnings on the street faces */
 for(const s of[-1,1]){if(R()<.75){const n=Math.floor((w-rad*2)/5);const ac=R.pick(AWNING);for(let i=0;i<n;i++){const x=cx-(n*5)/2+i*5+2.5,z=cz+s*d/2;
     dm.col(i%2?ac:R.pick(AWNING),MAT.MATTE);const a=[x-1.8,3.1,z+s*.05],b=[x+1.8,3.1,z+s*.05],cc=[x+1.8,2.55,z+s*1.25],e=[x-1.8,2.55,z+s*1.25];dm.face(a,b,cc,e);dm.face(e,cc,[cc[0],2.3,cc[2]],[e[0],2.3,e[2]])}}}
 if(!curtain&&R()<.4){const bw=Math.min(3.4,(w-rad*2)/2);for(let y=7;y<H-2;y+=3.5)for(let x=cx-w/2+rad+bw/2;x<=cx+w/2-rad-bw/2+.1;x+=bw*1.9){const z=cz+d/2+.55;dm.col(trim,MAT.MATTE).rbox(x,y,z,bw,.18,1.2,.07,1);dm.col(0x2d333b,MAT.METAL);dm.rod([x-bw/2,y+1,z+.55],[x+bw/2,y+1,z+.55],.045,5);for(let k=0;k<=4;k++){const px=x-bw/2+k*bw/4;dm.rod([px,y,z+.55],[px,y+1,z+.55],.025,4)}}}
 roofClutter(c,cx,cz,w-rad,d-rad,H,R)
}
function rowHouse(cx,cz,w,d,R,alongX){
 const c=chunk(cx,cz),m=c.main;const H=R.int(3,5)*3.5,brick=R()<.65,col=brick?R.pick(BRICKC):R.pick(HOUSEC);
 m.col(col,brick?MAT.BRICK:MAT.MASONRY).prism(rrect(cx,cz,w,d,.35,2),0,H,{cap:false,bay:3.2});
 m.col(R.pick(ROOFC),MAT.ROOF);gable(m,cx,H,cz,w+.5,d+.5,R.range(2.4,4.2),alongX);
 m.col(0xe6dcc6,MAT.MATTE).rbox(cx,H,cz,w+.6,.4,d+.6,.15,1);
 const dm=c.detail;dm.col(0x8a5446,MAT.BRICK).rbox(cx+w*.27,H+2.2,cz+d*.18,.7,2.6,.7,.08,1);dm.col(0x3a3a3f,MAT.METAL).cyl(cx+w*.27,H+3.5,cz+d*.18,.18,.18,.45,8);
 addBox(cx-w/2,cz-d/2,cx+w/2,cz+d/2,-5,H+4);mapShapes.push({x:cx,z:cz,w,d,c:'#b58976'})
}
function house(cx,cz,R,face){ /* face: +1 door to +z, -1 door to -z */
 const c=chunk(cx,cz),m=c.main,dm=c.detail;const w=R.range(9,11.5),d=R.range(8,10),H=R()<.6?7:3.8,col=R.pick(HOUSEC);
 m.col(col,MAT.MASONRY).prism(rrect(cx,cz,w,d,.6,3),0,H,{cap:false,bay:3.2});
 m.col(R.pick(ROOFC),MAT.ROOF);gable(m,cx,H,cz,w+1.1,d+1.1,R.range(2.2,3.6),R()<.6);
 const zf=cz+face*d/2;dm.col(0xf2efe8,MAT.MATTE);dm.rbox(cx,2.95,zf+face*1,3.6,.2,2.1,.08,2);for(const s of[-1,1])dm.cyl(cx+s*1.6,0,zf+face*1.85,.11,.11,2.9,10,false);
 dm.col(R.pick(AWNING),MAT.WOOD).rbox(cx,1.25,zf+face*.08,1.2,2.4,.15,.06,1);dm.col(0xd9b45a,MAT.METAL).sphere(cx+.4,1.25,zf+face*.2,.06);
 dm.col(0x8a5446,MAT.BRICK).rbox(cx-w*.3,H+1.8,cz,.7,2.4,.7,.08,1);
 addBox(cx-w/2,cz-d/2,cx+w/2,cz+d/2,-5,H+3.6);mapShapes.push({x:cx,z:cz,w,d,c:'#d2b79a'});
 const fz=zf+face*6;dm.col(0xf3f0e8,MAT.MATTE);for(const s of[-1,1]){dm.rod([cx+s*1.6,.75,fz],[cx+s*7,.75,fz],.05,5);dm.rod([cx+s*1.6,.45,fz],[cx+s*7,.45,fz],.05,5);for(let x=1.6;x<=7;x+=.6)dm.rbox(cx+s*x,.5,fz,.1,.85,.06,.03,1)}
 for(let i=0;i<4;i++)prop(R()<.5?'bush':'flowers',cx+(i<2?-1:1)*R.range(2.2,4.5),.12,zf+face*R.range(.8,1.4),R()*TAU,R.range(.6,1),R()<.5?R.pick(GREENS):R.pick(BLOSSOM));
}
function warehouse(cx,cz,w,d,R){
 const c=chunk(cx,cz),m=c.main,H=R.range(7,10),col=R.pick([0x8d9aa6,0xa8978a,0x6f8a86,0xb5ab92,0x8b6f68]);
 m.col(col,MAT.METAL).prism(rrect(cx,cz,w,d,.4,2),0,H,{cap:false});
 const seg=18;m.col(0x747c85,MAT.METAL);for(let i=0;i<seg;i++){const a=i/seg*Math.PI,b=(i+1)/seg*Math.PI,r=w/2+.3,rise=w*.2;const P=(t,z)=>[cx-Math.cos(t)*r,H+Math.sin(t)*rise,z];
  const na=[-Math.cos(a)*rise,Math.sin(a)*r],nb=[-Math.cos(b)*rise,Math.sin(b)*r];const V=(t,n,z)=>{const p=P(t,z),l=Math.hypot(n[0],n[1])||1;return m.v(p[0],p[1],p[2],n[0]/l,n[1]/l,0,t*r,z)};
  m.q(V(a,na,cz-d/2-.4),V(b,nb,cz-d/2-.4),V(b,nb,cz+d/2+.4),V(a,na,cz+d/2+.4));
  for(const s of[-1,1]){const z=cz+s*d/2,q=m.v(cx,H,z,0,0,s),p1=P(a,z),p2=P(b,z),v1=m.v(p1[0],p1[1],z,0,0,s),v2=m.v(p2[0],p2[1],z,0,0,s);m.tri(q,v1,v2)}}
 c.detail.col(0x3b414a,MAT.METAL);for(const x of[-w/4,w/4])c.detail.rbox(cx+x,2.4,cz+d/2+.06,4.4,4.8,.16,.05,1);
 addBox(cx-w/2,cz-d/2,cx+w/2,cz+d/2,-5,H+w*.2);mapShapes.push({x:cx,z:cz,w,d,c:'#8d98a0'})
}
function tank(x,z,r,h,R){const c=chunk(x,z),m=c.main;m.col(R.pick([0xd8dce0,0xb9c6cc,0xc9b99a]),MAT.METAL).cyl(x,0,z,r,r,h,28,false);m.sphere(x,h,z,r,r*.45,r,28,8,.5,1);for(let y=2;y<h;y+=3)m.col(0x8c949c).cyl(x,y,z,r+.08,r+.08,.25,28,false);addCircle(x,z,r);mapShapes.push({x,z,w:r*2,d:r*2,c:'#aab4ba',round:1})}

/* ---------- enterable rooms ---------- */
const INT=MAT.MATTE|INSIDE,IWOOD=MAT.WOOD|INSIDE,IMETAL=MAT.METAL|INSIDE,ITILE=MAT.TILE|INSIDE;
const F={
 chair(m,x,z,yaw,col){const c=Math.cos(yaw),s=Math.sin(yaw),P=(a,y,b)=>[x+a*c+b*s,y,z-a*s+b*c];m.col(col,IWOOD);m.sphere(x,.62,z,.27,.06,.27,10,6);m.rod(P(-.22,.62,-.22),P(-.22,1.2,-.26),.03,5);m.rod(P(.22,.62,-.22),P(.22,1.2,-.26),.03,5);m.rod(P(-.24,1.15,-.26),P(.24,1.15,-.26),.06,6);for(const[a,b]of[[-.18,-.18],[.18,-.18],[.18,.18],[-.18,.18]])m.rod(P(a,.16,b),P(a*.8,.6,b*.8),.028,5)},
 table(m,x,z,r=.6,col=0x8b5e3c){m.col(col,IWOOD).cyl(x,.92,z,r,r,.07,20);m.col(0x2b2e33,IMETAL).cyl(x,.16,z,.07,.07,.76,8,false);m.cyl(x,.16,z,.34,.3,.05,14)},
 cup(m,x,y,z){m.col(0xf4f1ea,INT).cyl(x,y,z,.06,.075,.13,10);m.col(0x4a2b18,INT).cyl(x,y+.131,z,.06,.06,.002,10)},
 plant(m,x,z,s=1){m.col(0xb0653f,INT).cyl(x,.16,z,.22*s,.32*s,.5*s,14);m.col(0x3f7a3a,INT);m.sphere(x,.16+.95*s,z,.4*s,.55*s,.4*s,11,8);m.sphere(x+.2*s,.16+.75*s,z+.1*s,.28*s,.3*s,.28*s,9,6);m.sphere(x-.18*s,.16+1.2*s,z-.05*s,.25*s,.32*s,.25*s,9,6)},
 counter(m,x,z,w,col){m.col(col,IWOOD).rbox(x,.68,z,w,1.04,.75,.12,3);m.col(0xe9e4da,INT).rbox(x,1.24,z,w+.2,.1,.95,.045,2)},
 shelf(m,x,z,w,yaw,R,kind){const c=Math.cos(yaw),s=Math.sin(yaw);const P=(a,b)=>[x+a*c+b*s,z-a*s+b*c];const bx=(a,y,b,sx,sy,sz,r=.02)=>{const[px,pz]=P(a,b);const sw=Math.abs(c)>.5;m.rbox(px,y,pz,sw?sx:sz,sy,sw?sz:sx,r,1)};
  m.col(0x6d4a30,IWOOD);bx(0,1.35,-.22,w,2.4,.06);bx(-w/2,1.35,0,.08,2.4,.5);bx(w/2,1.35,0,.08,2.4,.5);
  for(let k=0;k<5;k++){const y=.25+k*.55;m.col(0x6d4a30,IWOOD);bx(0,y,0,w,.06,.5);if(k===4)break;
   for(let a=-w/2+.15;a<w/2-.15;){const bw=kind==='books'?R.range(.05,.11):R.range(.18,.34),bh=kind==='books'?R.range(.28,.46):R.range(.16,.4);
    m.col(R.pick([0xb8433a,0x2f6f8f,0xd9a53a,0x4c8a55,0x7a4f88,0xe6ddc8,0x3a4150,0xd9704f]),INT);
    if(kind!=='books'&&R()<.5){const[px,pz]=P(a+bw/2,.03);m.cyl(px,y+.03,pz,bw*.4,bw*.4,bh,10)}else bx(a+bw/2,y+.03+bh/2,.03,bw*.9,bh,.3);a+=bw+.01}}},
 sofa(m,x,z,w,yaw,col){const c=Math.cos(yaw),s=Math.sin(yaw);const sw=Math.abs(c)>.5;const bx=(a,y,b,sx,sy,sz)=>m.rbox(x+a*c+b*s,y,z-a*s+b*c,sw?sx:sz,sy,sw?sz:sx,.14,3);m.col(col,INT);bx(0,.48,0,w,.45,.95);bx(0,.92,-.38,w,.65,.28);bx(-w/2,.72,0,.3,.55,.95);bx(w/2,.72,0,.3,.55,.95)},
 rug(m,x,z,rx,rz,col){m.col(col,INT).cyl(x,.161,z,1,1,.012,4,false);m.lathe(x,.172,z,[[1,0],[.001,.001]],28,rx,rz)},
 lamp(m,x,y,z){m.col(0x2c2f35,IMETAL).rod([x,y,z],[x,y-.6,z],.02,4);m.col(0x33373e,IMETAL).lathe(x,y-.85,z,[[.36,0],[.14,.24],[.03,.28]],16);m.col(0xffe3ae,MAT.GLOW|INSIDE).sphere(x,y-.82,z,.14,.09,.14,10,6)},
 art(m,x,y,z,w,h,R){m.col(0x3b2a1c,IWOOD).rbox(x,y,z,w+.16,h+.16,.08,.03,1);const pal=R.pick([[0xf0d9a0,0xd9603b,0x274c5e],[0xcfe3e8,0x3f7d6b,0xf2b441],[0x1f2a44,0xe56b6f,0xf6d8ae],[0xe8e1d3,0x6b4e9b,0x2f9c95]]);
  m.col(pal[0],INT).box(x,y,z+.05,w,h,.01);m.col(pal[1],INT).sphere(x+R.range(-.2,.2)*w,y+R.range(-.1,.25)*h,z+.06,w*.18,h*.22,.02,14,8);m.col(pal[2],INT).sphere(x+R.range(-.25,.25)*w,y-h*.25,z+.06,w*.36,h*.18,.025,14,8)}
};
/* wall running along x (front/back) or z (sides), with openings */
function wall(c,axis,fix,a0,a1,y,h,outSign,extCol,extMat,intCol,openings){
 const solid=(a,b,y0,y1)=>{if(b-a<.01||y1-y0<.01)return;const mid=(a+b)/2,cy=y+(y0+y1)/2;
  for(const[mb,off,col,mat]of[[c.main,outSign*.09,extCol,extMat],[c.main,-outSign*.09,intCol,INT]]){mb.col(col,mat);
   if(axis==='x')mb.box(mid,cy,fix+off,b-a,y1-y0,.18);else mb.box(fix+off,cy,mid,.18,y1-y0,b-a)}};
 let p=a0;
 for(const o of openings){solid(p,o.a,0,h);solid(o.a,o.b,0,o.y0);solid(o.a,o.b,o.y1,h);
  if(o.glass){const g=c.glass;g.col(0x9fc4d6,MAT.GLASS);const mid=(o.a+o.b)/2;if(axis==='x')g.box(mid,y+(o.y0+o.y1)/2,fix,o.b-o.a,o.y1-o.y0,.02);else g.box(fix,y+(o.y0+o.y1)/2,mid,.02,o.y1-o.y0,o.b-o.a);
   const f=c.detail;f.col(0x2e333a,MAT.METAL);const n=Math.max(1,Math.round((o.b-o.a)/2.2));for(let i=0;i<=n;i++){const q=lerp(o.a,o.b,i/n);if(axis==='x')f.box(q,y+(o.y0+o.y1)/2,fix,.09,o.y1-o.y0,.26);else f.box(fix,y+(o.y0+o.y1)/2,q,.26,o.y1-o.y0,.09)}
   for(const yy of[o.y0,o.y1]){if(axis==='x')f.box(mid,y+yy,fix,o.b-o.a,.1,.3);else f.box(fix,y+yy,mid,.3,.1,o.b-o.a)}}
  const colr=(a,b)=>{if(b-a<.01)return;if(axis==='x')addBox(a,fix-.2,b,fix+.2,y-1,y+h);else addBox(fix-.2,a,fix+.2,b,y-1,y+h)};
  colr(p,o.a);if(!o.door)colr(o.a,o.b);p=o.b}
 solid(p,a1,0,h);if(a1-p>.01){if(axis==='x')addBox(p,fix-.2,a1,fix+.2,y-1,y+h);else addBox(fix-.2,p,fix+.2,a1,y-1,y+h)}
}
function makeRoom(o){
 const{x,zf,w,d,name,type}=o,y=o.y===undefined?.12:o.y-.04,h=o.h||4.8,R=rng(Math.floor(x*13+zf*7)),c=chunk(x,zf-d/2),m=c.main,dm=c.detail;
 const x0=x-w/2,x1=x+w/2,z0=zf-d,z1=zf,ext=o.col,extMat=o.mat===undefined?MAT.MASONRY:o.mat,inner=o.inner||0xeee6d6,dw=o.door||3;
 const front=[];const winA=x0+.9,winB=x-dw/2-.7;
 if(winB-winA>1.2)front.push({a:winA,b:winB,y0:.7,y1:3.5,glass:1});
 front.push({a:x-dw/2,b:x+dw/2,y0:0,y1:3.4,door:1});
 if(winB-winA>1.2)front.push({a:x+dw/2+.7,b:x1-.9,y0:.7,y1:3.5,glass:1});
 wall(c,'x',z1,x0,x1,y,h,1,ext,extMat,inner,front);wall(c,'x',z0,x0,x1,y,h,-1,ext,extMat,inner,[]);
 const side=d>9?[{a:z0+d*.3,b:z0+d*.72,y0:1.1,y1:3.3,glass:1}]:[];
 wall(c,'z',x0,z0,z1,y,h,-1,ext,extMat,inner,side);wall(c,'z',x1,z0,z1,y,h,1,ext,extMat,inner,side);
 m.col(o.floor||0x9a6b45,o.floorMat||IWOOD).flat(x0,z0,x1,z1,y+.04);platforms.push({x0,z0,x1,z1:z1+.3,y:y+.04});
 m.col(0xf3efe6,INT).flat(x0,z0,x1,z1,y+h-.02);
 m.col(0x5d6168,MAT.MATTE).box(x,y+h+.15,z1-d/2,w+.6,.3,d+.6);
 const up=o.upper===undefined?R.int(1,3)*3.5:o.upper;
 if(up>0)addBox(x0,z0,x1,z1,y+h,y+h+.3+up);
 if(up>0){const f=rrect(x,z1-d/2,w,d,o.round||.3,o.round?8:2);m.col(o.upperCol||ext,o.upperMat===undefined?extMat:o.upperMat).prism(f,y+h+.3,y+h+.3+up,{capCol:0x656a70,v0:y+h+.3-3.5,bay:o.upperMat===MAT.CURTAIN?2.4:3.2});
  ledge(m,f,y+h+.2,.45,.4,0xded6c4);ledge(m,f,y+h+.3+up-.3,.8,.35,0xded6c4)}
 else{m.col(0xded6c4,MAT.MATTE);for(const[a,b,cc,e]of[[x,z1+.2,w+.8,.4],[x,z0-.2,w+.8,.4],[x0-.2,z1-d/2,.4,d],[x1+.2,z1-d/2,.4,d]])m.rbox(a,y+h+.55,b,cc,.55,e,.12,2)}
 /* door frame, open leaves, awning, sign */
 dm.col(0x262a31,MAT.METAL);for(const s of[-1,1])dm.box(x+s*(dw/2),y+1.7,z1,.14,3.4,.34);dm.box(x,y+3.45,z1,dw+.14,.14,.34);
 for(const s of[-1,1]){c.glass.col(0xaed2e2,MAT.GLASS|INSIDE).box(x+s*(dw/2-.04),y+1.65,z1-.75,.03,3.1,1.35);dm.col(0xc9a35c,IMETAL).rod([x+s*(dw/2-.1),y+1,z1-1.25],[x+s*(dw/2-.1),y+2,z1-1.25],.035,6)}
 const ac=o.accent||R.pick(AWNING);dm.col(ac,MAT.MATTE);for(let i=0,n=Math.floor(w/1.2);i<n;i++){const a=x0+i*w/n,b=a+w/n;dm.col(i%2?ac:0xf1ead9,MAT.MATTE);dm.face([a,y+4.05,z1+.2],[b,y+4.05,z1+.2],[b,y+3.6,z1+1.5],[a,y+3.6,z1+1.5]);dm.face([a,y+3.6,z1+1.5],[b,y+3.6,z1+1.5],[b,y+3.38,z1+1.5],[a,y+3.38,z1+1.5])}
 dm.col(0x222733,MAT.METAL).rbox(x,y+h-.1,z1+.3,Math.min(w-1,8.3),1.5,.2,.08,2);signBoard(dm,x,y+h-.1,z1+.41,Math.min(w-1.4,7.8),1.3,name,o.signBg);
 rooms.push({x0,x1,z0,z1,y:y+.04,h,name,type,x,z:z1-d/2,door:{x,z:z1}});
 places.push({name,type,x,z:z1+3.5,y:y+.04,enter:1});
 furnish(type,c,x,z0,w,d,y,h,R,name);
}
function furnish(type,c,x,z0,w,d,y,h,R,name){
 const m=new MB();m.at(0,y-.12,0);const x0=x-w/2,x1=x+w/2,z1=z0+d,mz=(z0+z1)/2;
 /* furniture is authored for floor height .16 */
 const col=(a,b,cc,e)=>addBox(a,b,cc,e,y-1,y+3);
 for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2)F.lamp(m,x+i*w*.24,h+.1,mz+j*d*.22);
 const spot=(id,a,b,yaw=0)=>{(npcSpots[id]||(npcSpots[id]=[])).push({x:a,z:b,y:y+.04,yaw,name})};
 if(type==='cafe'||type==='diner'){
  F.counter(m,x-w*.18,z0+2.2,w*.5,type==='cafe'?0x5a3a28:0xb23a32);col(x-w*.43,z0+1.8,x+w*.07,z0+2.6);
  m.col(0xb9bec6,IMETAL).rbox(x-w*.3,1.55,z0+2.2,.8,.55,.5,.08,2);m.col(0x222222,IMETAL).rbox(x-w*.3,1.45,z0+2.45,.6,.2,.05,.02,1);for(let i=0;i<6;i++)F.cup(m,x-w*.14+i*.28,1.29,z0+2.3);
  m.col(0x2b2320,INT).rbox(x-w*.18,2.9,z0+.2,w*.46,1.3,.08,.04,1);signBoard(m,x-w*.18,2.9,z0+.26,w*.42,1.05,type==='cafe'?'Flat white · Chai · Buns':'Pancakes · Curry · Shakes','#1e2b24','#f3ead2');
  F.shelf(m,x+w*.3,z0+.45,2.6,0,R,'jars');col(x+w*.3-1.4,z0+.1,x+w*.3+1.4,z0+.8);
  const tc=type==='cafe'?0x8b5e3c:0xd9d4cc;for(const[a,b]of[[-.28,.2],[.24,.14],[.26,-.14]]){const tx=x+a*w,tz=mz+b*d;F.table(m,tx,tz,.62,tc);addCircle(tx,tz,.6,y-1,y+2);F.cup(m,tx+.15,.99,tz);F.chair(m,tx-1.05,tz,Math.PI/2,0x70482e);F.chair(m,tx+1.05,tz,-Math.PI/2,0x70482e)}
  F.plant(m,x0+.7,z1-.7);F.plant(m,x1-.7,z1-.7);F.art(m,x+w*.05,2.6,z0+.22,1.4,1,R);spot(type,x-w*.18,z0+1.2,0)}
 else if(type==='library'){
  for(let a=x0+1.9;a<x1-1.5;a+=3.4){F.shelf(m,a,z0+.45,3,0,R,'books')}col(x0,z0,x1,z0+.8);
  for(const s of[-1,1])for(let b=z0+3.6;b<z1-4;b+=3){F.shelf(m,x+s*(w/2-2.6),b,3.2,0,R,'books');col(x+s*(w/2-2.6)-1.65,b-.3,x+s*(w/2-2.6)+1.65,b+.3)}
  F.rug(m,x,mz+1,2.6,3.2,0x8e3b3b);F.table(m,x,mz+1,1.1,0x6a4227);col(x-1,mz,x+1,mz+2);F.chair(m,x-1.7,mz+1,Math.PI/2,0x5a3a24);F.chair(m,x+1.7,mz+1,-Math.PI/2,0x5a3a24);
  m.col(0x2f7a58,INT).lathe(x,.99,mz+1,[[.05,0],[.03,.4],[.22,.42],[.1,.6]],12);spot(type,x+2.4,mz-1.6,0)}
 else if(type==='market'){
  for(const s of[-1,1])for(let k=0;k<2;k++){const a=x+s*(1.9+k*2.9);if(Math.abs(a-x)>w/2-1.6)continue;for(const[q,yaw]of[[-.27,-Math.PI/2],[.27,Math.PI/2]])F.shelf(m,a+q,mz-1,d*.42,yaw,R,'goods');col(a-.55,mz-1-d*.21,a+.55,mz-1+d*.21)}
  F.counter(m,x1-2.6,z1-3,2.6,0x2f6b57);col(x1-3.9,z1-3.4,x1-1.3,z1-2.6);m.col(0x222630,IMETAL).rbox(x1-2.2,1.5,z1-3,.5,.4,.35,.06,2);
  for(let i=0;i<3;i++){const bx=x0+1.4+i*1.5;m.col(0x8a6038,IWOOD).rbox(bx,.6,z1-2.2,1.2,.7,.9,.08,2);for(let k=0;k<26;k++){m.col([0xd9402f,0xf0a020,0x6aa83a][i],INT).sphere(bx+R.range(-.45,.45),1+R.range(0,.18),z1-2.2+R.range(-.3,.3),.13,.13,.13,8,6)}col(bx-.65,z1-2.7,bx+.65,z1-1.7)}
  F.shelf(m,x,z0+.45,w*.6,0,R,'goods');col(x-w*.3,z0,x+w*.3,z0+.8);spot(type,x1-2.6,z1-4,0)}
 else if(type==='arcade'){
  const cab=(a,b,yaw)=>{const s=Math.sin(yaw),cc=Math.cos(yaw),col_=R.pick([0x3b2a6e,0x9c2f5c,0x1d5f78,0x2b2b35]);m.col(col_,IMETAL).rbox(a,1.1,b,.95,1.9,.85,.14,3);const fx=a+s*.45,fz=b+cc*.45;m.col(R.pick([0x46e0ff,0xff4fb0,0x8cff6a,0xffc23a]),MAT.GLOW|INSIDE).rbox(fx,1.5,fz,Math.abs(cc)>.5?.66:.04,.52,Math.abs(cc)>.5?.04:.66,.015,1);m.col(0x111318,IMETAL).rbox(a+s*.55,1.02,b+cc*.55,Math.abs(cc)>.5?.85:.3,.12,Math.abs(cc)>.5?.3:.85,.04,1);m.col(0xe63b3b,INT).sphere(a+s*.6-.15*cc,1.14,b+cc*.6+.15*s,.05);m.col(R.pick([0xff4fb0,0x46e0ff]),MAT.GLOW|INSIDE).rbox(a,2.18,b,.9,.14,.8,.05,1);col(a-.55,b-.55,a+.55,b+.55)};
  for(let a=x0+1.6;a<x1-1.4;a+=1.8)cab(a,z0+.75,0);for(let b=z0+3.2;b<z1-3;b+=1.8){cab(x0+.75,b,Math.PI/2);cab(x1-.75,b,-Math.PI/2)}
  m.col(0x2d6b8f,INT).rbox(x,.75,mz+.6,1.8,.3,3,.14,3);m.col(0x222831,IMETAL).rbox(x,.4,mz+.6,1.4,.5,2.4,.1,2);m.col(0xf5f5f5,MAT.GLOW|INSIDE).cyl(x,.91,mz+.6,.09,.09,.03,14);col(x-.9,mz-.9,x+.9,mz+2.1);spot(type,x+2.6,mz+1,0)}
 else if(type==='museum'){
  for(let i=-1;i<=1;i++){const px=x+i*w*.28;m.col(0xe8e6e0,INT).rbox(px,.66,mz-1,1.1,1,1.1,.08,2);col(px-.6,mz-1.6,px+.6,mz-.4);
   if(i===0){m.col(0xc9a45a,IMETAL);m.lathe(px,1.16,mz-1,[[.35,0],[.12,.2],[.4,.7],[.5,1],[.2,1.35],[.3,1.5],[.001,1.7]],22)}else if(i<0){m.col(0x3d7f86,IMETAL);let p=[px+.5,1.7,mz-1];for(let k=1;k<=24;k++){const a=k/24*TAU,q=[px+Math.cos(a)*.5,1.7+Math.sin(a*2)*.3,mz-1+Math.sin(a)*.5];m.rod(p,q,.11,8);m.sphere(q[0],q[1],q[2],.11);p=q}}else{m.col(0xd8d3c6,INT);m.sphere(px,1.75,mz-1,.42,.58,.42,16,12);m.sphere(px,2.5,mz-1,.24,.3,.25,14,10);m.col(0xb9523f,INT).sphere(px,2.82,mz-1,.11)}}
  for(let a=x0+2.4;a<x1-2;a+=3.6)F.art(m,a,2.5,z0+.22,2.2,1.6,R);
  for(const s of[-1,1])F.sofa(m,x+s*3.2,z1-3.4,2.2,Math.PI,0x6d2f3f);col(x-4.4,z1-3.9,x-2,z1-2.9);col(x+2,z1-3.9,x+4.4,z1-2.9);F.rug(m,x,mz+1.5,2,3,0x7b2d38);spot(type,x+2.2,mz+1.2,0)}
 else if(type==='home'||type==='cabin'){
  const bx=x0+2,bz=z0+2.2;m.col(0x6b4a30,IWOOD).rbox(bx,.45,bz,2,.45,3,.1,2);m.col(0xf2eee6,INT).rbox(bx,.75,bz+.05,1.9,.3,2.85,.14,3);m.col(type==='cabin'?0x8a3b2f:0x3f6f9c,INT).rbox(bx,.82,bz+.55,1.98,.3,1.85,.14,3);m.col(0xffffff,INT).rbox(bx,.98,bz-.95,1.3,.22,.55,.11,3);m.col(0x6b4a30,IWOOD).rbox(bx,1,bz-1.55,2.1,1.2,.15,.07,2);col(bx-1.1,z0,bx+1.1,bz+1.5);
  F.sofa(m,x1-2.4,z0+1.1,2.6,0,type==='cabin'?0x5d6b3a:0xc4633f);col(x1-3.9,z0,x1-.9,z0+1.7);F.table(m,x1-2.4,z0+2.8,.55);addCircle(x1-2.4,z0+2.8,.55,y-1,y+2);F.cup(m,x1-2.4,.99,z0+2.8);
  F.rug(m,x+.4,mz+.6,2,1.8,0xb8874f);F.shelf(m,x1-.45,mz+1,2.2,-Math.PI/2,R,'books');col(x1-.8,mz-.2,x1,mz+2.2);F.plant(m,x0+.7,z1-.9,1.1);F.art(m,x+1,2.5,z0+.22,1.3,.9,R);
  if(type==='cabin'){m.col(0x77706a,MAT.BRICK|INSIDE).rbox(x0+.6,1.2,mz+1.4,.8,2.1,1.8,.15,2);m.col(0xff8a2a,MAT.GLOW|INSIDE);m.sphere(x0+1.02,.6,mz+1.4,.1,.3,.4,10,8);col(x0,mz+.4,x0+1.1,mz+2.4)}
  interacts.push({x:bx+1.6,z:bz,y:y+.04,r:2,label:'Rest until the next part of the day',act:'sleep'});places[places.length-1].icon='bed';spot(type,x+1,mz+1,0)}
 else if(type==='florist'){
  for(let k=0;k<22;k++){const s=k%2?1:-1,a=x+s*(w/2-1-R()*1.2),b=R.range(z0+1,z1-2);m.col(0x9aa0a6,IMETAL).cyl(a,.16,b,.2,.27,.55,12);m.col(0x3f7a3a,INT).sphere(a,.85,b,.25,.22,.25,9,6);const fc=R.pick([0xe0465f,0xf2b134,0x9b5fc0,0xf6f0f0,0xf07f4f]);for(let q=0;q<9;q++)m.col(fc,INT).sphere(a+R.range(-.22,.22),1+R.range(0,.18),b+R.range(-.22,.22),.08)}
  col(x0,z0,x0+2.3,z1-1.8);col(x1-2.3,z0,x1,z1-1.8);F.counter(m,x,z0+2,2.6,0x477a5d);col(x-1.3,z0+1.6,x+1.3,z0+2.4);F.shelf(m,x,z0+.45,3.2,0,R,'jars');spot(type,x,z0+1.1,0)}
 else if(type==='police'||type==='clinic'){
  F.counter(m,x,z0+2.6,w*.45,type==='police'?0x2c4a72:0x4a8f8a);col(x-w*.23,z0+2.2,x+w*.23,z0+3);m.col(0x20242b,IMETAL).rbox(x+1,1.55,z0+2.5,.7,.45,.08,.03,1);
  for(let i=-1;i<=1;i+=2){for(let k=0;k<3;k++)F.chair(m,x+i*(w/2-1),mz+k*1.2,-i*Math.PI/2,0x3a4a63);col(x+i*(w/2-1)-.35,mz-.4,x+i*(w/2-1)+.35,mz+2.8)}
  F.shelf(m,x-w*.3,z0+.45,3,0,R,'books');F.plant(m,x1-.8,z0+.8);signBoard(m,x+w*.18,2.8,z0+.22,3,.75,type==='police'?'Meridian Bay Police':'Harbor Clinic','#1d3557','#fff');spot(type,x,z0+1.6,0)}
 else if(type==='gym'){
  for(let i=0;i<4;i++){const a=x0+2+i*(w-4)/3;m.col(0x2a2d33,IMETAL).rbox(a,.35,z0+2,.9,.3,2,.1,2);m.col(0x7b8188,IMETAL);m.rod([a-.4,.4,z0+1.2],[a-.4,1.5,z0+1.1],.045);m.rod([a+.4,.4,z0+1.2],[a+.4,1.5,z0+1.1],.045);m.col(0x41d0c0,MAT.GLOW|INSIDE).rbox(a,1.55,z0+1.1,.7,.3,.06,.03,1);col(a-.5,z0+.9,a+.5,z0+3)}
  for(let k=0;k<6;k++){const a=x0+1.4,b=mz+k*.7;m.col(0x8a9097,IMETAL).rod([a-.3,.4,b],[a+.3,.4,b],.03);m.col(0x222428,IMETAL);m.sphere(a-.3,.4,b,.14);m.sphere(a+.3,.4,b,.14)}
  F.rug(m,x+1.5,mz+1,2.2,2.2,0x35618a);for(const a of[2,3.3]){m.col(0x2b2f36,IMETAL).rod([x+a,.7,mz-1.4],[x+a,.2,mz-1.4],.06);m.sphere(x+a,.75,mz-1.4,.3)}spot(type,x+1.5,mz+1,0)}
 else if(type==='hotel'){
  F.rug(m,x,mz+1,2.2,d*.36,0x8c2f39);F.counter(m,x-w*.28,z0+3,5,0x3b2b22);col(x-w*.28-2.6,z0+2.5,x-w*.28+2.6,z0+3.5);
  for(const s of[-1,1]){m.col(0xe7dfce,INT);for(const b of[z0+d*.35,z0+d*.7]){m.cyl(x+s*w*.18,.16,b,.34,.3,h-.2,18);addCircle(x+s*w*.18,b,.35,y-1,y+h)}F.plant(m,x+s*(w/2-1),z1-1.2,1.3)}
  F.sofa(m,x+w*.3,mz+1.5,3,Math.PI,0x2f5d62);F.sofa(m,x+w*.3,mz-1.6,3,0,0x2f5d62);F.table(m,x+w*.3,mz,.7,0xc9a35c);col(x+w*.3-1.7,mz-2.2,x+w*.3+1.7,mz+2.1);
  F.art(m,x-w*.28,2.9,z0+.22,3,1.5,R);m.col(0xc9a35c,IMETAL).rbox(x,1.9,z0+.3,3.4,3.5,.3,.06,2);m.col(0x39414d,IMETAL).rbox(x,1.75,z0+.48,2.6,3.1,.06,.02,1);m.col(0xc9a35c,IMETAL).box(x,1.75,z0+.52,.05,3.1,.02);signBoard(m,x,3.95,z0+.47,2.6,.45,'Sky deck elevator','#3b2b22');
  spot(type,x-w*.28,z0+2,0)}
 else if(type==='showroom'){
  for(const s of[-1,1])F.plant(m,x+s*(w/2-1),z0+1,1.4);F.counter(m,x,z0+1.8,3,0x1f2a3a);col(x-1.6,z0+1.4,x+1.6,z0+2.2);signBoard(m,x,3.4,z0+.22,6,1.2,'VOLT ARROW · VIREO GT','#101828','#9be7ff');spot(type,x+2.8,z0+2,0)}
 mergeInto(c.detail,m)
}
function mergeInto(dst,src){const base=dst.n;for(let i=0;i<src.n;i++){const o=i*9;dst.col([src.u[o*4+32]/255,src.u[o*4+33]/255,src.u[o*4+34]/255],src.u[o*4+35]);dst.v(src.f[o],src.f[o+1],src.f[o+2],src.f[o+3],src.f[o+4],src.f[o+5],src.f[o+6],src.f[o+7])}for(const i of src.idx)dst.idx.push(base+i)}

/* ================= city layout ================= */
const blockX0=i=>-800+100*i+7;
function districtOf(cx,cz){if(Math.abs(cx)<=250&&Math.abs(cz)<=250)return'downtown';if(cz<-350&&cx>-150)return'suburb';if(cx<-350&&cz>-350)return'oldtown';if(cz>350&&cx>250)return'industrial';return'midtown'}
/* enterable places: [blockI, blockJ, quadrant 0=SW 1=SE, type, name, extra] */
const ENTER=[
 [7,8,0,'cafe','Kettle & Crumb',{col:0xb5684a,mat:MAT.BRICK}],
 [7,8,1,'market','Lantern Corner Shop',{col:0x4f7f74}],
 [7,9,0,'showroom','Arrow Motors',{col:0x2f3b4c,mat:MAT.METAL,w:26,d:18,h:6,door:10,upper:0,floorMat:ITILE,floor:0xdcdde0,signBg:'#101828'}],
 [8,8,0,'hotel','The Meridian Spire',{col:0xd9cdb4,w:30,d:24,h:5.6,door:4.4,upper:140,upperCol:0x6f9ab8,upperMat:MAT.CURTAIN,round:9,floorMat:ITILE,floor:0xd8d0c0}],
 [9,6,1,'library','Odile Public Library',{col:0xcbb99c,w:22,d:18,h:5.2}],
 [6,9,1,'museum','Bay Museum of Art',{col:0xdad4c6,w:26,d:18,h:5.8,floorMat:ITILE,floor:0xcfc8ba}],
 [9,9,0,'police','Police Station',{col:0x5c7396}],
 [8,10,1,'arcade','Nova Arcade',{col:0x4a3578,inner:0x3a2d55,floor:0x2c2540,signBg:'#2a0f45'}],
 [4,9,0,'diner','Marco’s Diner',{col:0xc9483c,mat:MAT.METAL,upper:0,floorMat:ITILE,floor:0xe8e2d8}],
 [7,6,1,'florist','Petal & Stem',{col:0xd99aa6,floorMat:ITILE,floor:0xb9a48c}],
 [3,7,0,'home','Your Loft',{col:0xa65643,mat:MAT.BRICK,w:15,d:13}],
 [2,9,1,'cafe','Old Town Bakery',{col:0xc08a62,mat:MAT.BRICK}],
 [2,5,0,'market','Cobble Lane Grocer',{col:0x9a6a58,mat:MAT.BRICK}],
 [3,11,1,'library','Secondhand Pages',{col:0x7e5347,mat:MAT.BRICK,w:17,d:14}],
 [5,4,0,'clinic','Harbor Clinic',{col:0xe6e8ea,floorMat:ITILE,floor:0xd5dde0}],
 [10,4,1,'gym','Ironwave Gym',{col:0x394150,floor:0x44484f,w:20,d:15}],
 [12,9,0,'diner','Night Owl Diner',{col:0x2f7d7a,mat:MAT.METAL,upper:0,floorMat:ITILE,floor:0x2b3138}],
 [10,12,1,'arcade','Dockside Games',{col:0x1d5f78,inner:0x223848,floor:0x1c2a38}],
 [6,3,0,'cafe','Summit View Coffee',{col:0x6f8a6a}],
 [9,2,1,'market','Maple Mini Mart',{col:0xe2cba2}],
 [12,2,0,'home','Maple Street House',{col:0xe9dfc9,w:14,d:12,upper:0,roof:1}],
 [13,3,1,'home','Blue Door House',{col:0xc9d8de,w:14,d:12,upper:0,roof:1}],
 [4,6,1,'florist','Glasshouse Flowers',{col:0xcfe0c5,floorMat:ITILE,floor:0xb9a48c}],
 [11,8,0,'gym','Midtown Fitness',{col:0x8b97a0,floor:0x44484f}],
];
const SPECIAL={'5,7':'park','6,7':'park','5,8':'park','6,8':'park','8,7':'plaza','11,5':'stadium'};
function streetFurniture(i,j,R,dist){
 const x0=blockX0(i),z0=blockX0(j),x1=x0+86,z1=z0+86;
 const tree=dist!=='industrial',leaf=dist==='oldtown'&&R()<.3?R.pick(BLOSSOM):R.pick(GREENS);
 for(let s=0;s<4;s++){ /* 0 north edge,1 east,2 south,3 west */
  const at=(t,inset)=>s===0?[x0+t,z0+inset]:s===1?[x1-inset,z0+t]:s===2?[x1-t,z1-inset]:[x0+inset,z1-t];
  const yaw=[Math.PI,Math.PI/2,0,-Math.PI/2][s];
  for(const t of[13,43,73]){if(dist==='stadium'&&s===2&&t===43)continue;const[x,z]=at(t,.7);prop('lamp',x,.12,z,yaw);addCircle(x,z,.2,-1,6);lampPts.push([x+Math.sin(yaw)*1.4,5.9,z+Math.cos(yaw)*1.4])}
  if(tree)for(const t of[28,58]){const[tx,tz]=at(t,1.3);if(R()<.8&&Math.hypot(tx+60,tz-92)>22){const x=tx,z=tz;prop('tree',x,.1,z,R()*TAU,R.range(.75,1.05),leaf);addCircle(x,z,.28,-1,4)}}
  if(R()<.35){const[x,z]=at(36,1.5);prop('bench',x,.12,z,yaw);addCircle(x,z,.7,-1,1.4)}
  if(R()<.3){const[x,z]=at(9,.9);prop('hydrant',x,.12,z,0);addCircle(x,z,.25,-1,1)}
  if(R()<.35){const[x,z]=at(50,.9);prop('bin',x,.12,z,0);addCircle(x,z,.35,-1,1.2)}
 }
 for(const[x,z]of[[x0+1,z0+1],[x1-1,z0+1],[x1-1,z1-1],[x0+1,z1-1]]){prop('signal',x,.12,z,0);addCircle(x,z,.18,-1,5)}
}
function lotGround(i,j,col,mat){const x0=blockX0(i),z0=blockX0(j),c=chunk(x0+43,z0+43),m=c.main;
 m.col(0xa19d96,MAT.PAVE);m.flat(x0,z0,x0+86,z0+4,.12);m.flat(x0,z0+82,x0+86,z0+86,.12);m.flat(x0,z0+4,x0+4,z0+82,.12);m.flat(x0+82,z0+4,x0+86,z0+82,.12);
 m.col(0x8f8b85,MAT.MATTE);m.face([x0,0,z0+86],[x0+86,0,z0+86],[x0+86,.12,z0+86],[x0,.12,z0+86]);m.face([x0+86,0,z0],[x0,0,z0],[x0,.12,z0],[x0+86,.12,z0]);m.face([x0,0,z0],[x0,0,z0+86],[x0,.12,z0+86],[x0,.12,z0]);m.face([x0+86,0,z0+86],[x0+86,0,z0],[x0+86,.12,z0],[x0+86,.12,z0+86]);
 m.col(col,mat);m.flat(x0+4,z0+4,x0+82,z0+82,.12)}
function buildBlock(i,j){
 const x0=blockX0(i),z0=blockX0(j),cx=x0+43,cz=z0+43,R=rng(1000+i*97+j*131);const special=SPECIAL[i+','+j],dist=districtOf(cx,cz);
 const enter=ENTER.filter(e=>e[0]===i&&e[1]===j);
 if(special==='park')return buildPark(i,j,R);if(special==='plaza')return buildPlaza(i,j,R);if(special==='stadium')return buildStadium(i,j,R);
 const green=dist==='suburb';
 lotGround(i,j,green?0x5f8a45:dist==='industrial'?0x77767a:dist==='oldtown'?0xa68f7a:0x9d9b97,green?MAT.GRASS:MAT.PAVE);
 streetFurniture(i,j,R,dist);
 const quad=q=>[x0+4+19.5+(q%2)*39,z0+4+19.5+(q<2?39:0)]; /* 0 SW,1 SE,2 NW,3 NE */
 for(const e of enter){const[qx]=quad(e[2]),o=Object.assign({w:19,d:15},e[5]);makeRoom(Object.assign(o,{x:qx,zf:z0+78,name:e[4],type:e[3]}));
  if(o.roof){const c=chunk(qx,z0+78-o.d/2);c.main.col(0x8d4334,MAT.ROOF);gable(c.main,qx,.12+4.8+.3,z0+78-o.d/2,o.w+1.2,o.d+1.2,3.4,true)}
  mapShapes.push({x:qx,z:z0+78-o.d/2,w:o.w,d:o.d,c:'#f2c14e'});
  for(const s of[-1,1]){prop('bush',qx+s*(o.w/2+1.4),.12,z0+77,R()*TAU,1,R.pick(GREENS))}}
 const used=q=>enter.some(e=>e[2]===q);
 if(enter.length){
  for(let q=0;q<4;q++){if(used(q)){continue}const[qx,qz]=quad(q);
   if(dist==='downtown')tower(qx,qz,30,30,R,R.range(55,130));else if(dist==='oldtown'){rowHouse(qx-8,qz,13,22,R,false);rowHouse(qx+8,qz,13,22,R,false)}
   else if(dist==='suburb')house(qx,qz,R,q<2?1:-1);else if(dist==='industrial')warehouse(qx,qz,28,30,R);else midrise(qx,qz,R.range(26,34),R.range(26,34),R)}
  return}
 if(dist==='downtown'){
  if(R()<.45){tower(cx,cz,R.range(46,58),R.range(46,58),R,R.range(130,230))}
  else for(let q=0;q<4;q++){const[qx,qz]=quad(q);if(R()<.8)tower(qx,qz,R.range(27,33),R.range(27,33),R,R.range(55,160));else midrise(qx,qz,30,30,R,20,40)}}
 else if(dist==='midtown'){
  if(R()<.16){tower(cx,cz,42,42,R,R.range(60,110))}
  else for(let q=0;q<4;q++){const[qx,qz]=quad(q);midrise(qx,qz,R.range(27,35),R.range(27,35),R,14,R()<.15?70:40)}}
 else if(dist==='oldtown'){
  for(const s of[0,1]){let x=x0+6;while(x<x0+78){const w=Math.min(R.range(9,14),x0+80-x);if(w<7)break;rowHouse(x+w/2,s?z0+74:z0+12,w-.3,R.range(12,15),R,true);x+=w}}
  for(const s of[0,1]){let z=z0+22;while(z<z0+62){const d=Math.min(R.range(9,13),z0+64-z);if(d<7)break;rowHouse(s?x0+74:x0+12,z+d/2,R.range(12,14),d-.3,R,false);z+=d}}
  prop('tree',cx,.12,cz,0,1.5,R.pick(BLOSSOM));addCircle(cx,cz,.45);for(let k=0;k<5;k++){const x=cx+R.range(-12,12),z=cz+R.range(-12,12);if(Math.hypot(x-cx,z-cz)>4){prop('umbrella',x,.12,z,R()*TAU,1,hex(R.pick(AWNING)));addCircle(x,z,.6,-1,2.5)}}}
 else if(dist==='suburb'){
  for(let k=0;k<3;k++){house(x0+17+k*26,z0+66,R,1);house(x0+17+k*26,z0+20,R,-1)}
  for(let k=0;k<14;k++){const x=x0+R.range(8,78),z=z0+R.range(34,52);prop(R()<.6?'tree':'pine',x,.1,z,R()*TAU,R.range(.7,1.2),R.pick(GREENS));addCircle(x,z,.3)}}
 else{ /* industrial */
  if(R()<.6){warehouse(x0+24,cz,30,R.range(50,66),R);warehouse(x0+63,z0+28,28,30,R);tank(x0+53,z0+64,7,R.range(8,15),R);tank(x0+71,z0+64,7,R.range(8,15),R)}
  else{warehouse(cx,z0+24,62,30,R);const c=chunk(cx,cz);for(let k=0;k<22;k++){const x=x0+R.int(1,6)*10+4,z=z0+50+R.int(0,3)*8,lv=R.int(0,1);c.main.col(R.pick([0xb8452f,0x2f6f9c,0x3e8a5c,0xd09a2a,0x7a7f88]),MAT.METAL).rbox(x,.12+1.3+lv*2.6,z,8,2.55,3.2,.12,1);addBox(x-4,z-1.6,x+4,z+1.6,-1,3+lv*2.6)}}
  const c=chunk(cx,cz);if(R()<.4){const sx=x0+75,sz=z0+12;c.main.col(0xb9b2a6,MAT.BRICK).cyl(sx,0,sz,2.4,1.5,40,20);c.main.col(0xc0392b,MAT.MATTE);for(const y of[30,35])c.main.cyl(sx,y,sz,1.85,1.75,2,20,false);addCircle(sx,sz,2.4)}}
}
function buildPark(i,j,R){
 const x0=blockX0(i),z0=blockX0(j),cx=x0+43,cz=z0+43,c=chunk(cx,cz),m=c.main,dm=c.detail;
 lotGround(i,j,0x5b9144,MAT.GRASS);streetFurniture(i,j,R,'park');
 m.col(0xd8c8a4,MAT.PAVE);m.flat(cx-2.5,z0+4,cx+2.5,z0+82,.14);m.flat(x0+4,cz-2.5,cx-2.5,cz+2.5,.14);m.flat(cx+2.5,cz-2.5,x0+82,cz+2.5,.14);
 const which=(i-5)+(j-7)*2;
 if(which===0){ /* lake */
  const lx=x0+23,lz=z0+23;m.col(0xc9b48a,MAT.MATTE).lathe(lx,.12,lz,[[17.6,0],[17,.18],[16,.12]],48,1,.95);m.col(0x1a6070,MAT.WATER).lathe(lx,.2,lz,[[16.2,0],[8,0],[.01,0]],48,1,.95);
  addCircle(lx,lz,15.6,-1,2);for(let k=0;k<26;k++){const a=k/26*TAU;prop('bush',lx+Math.cos(a)*18.6,.12,lz+Math.sin(a)*17.6,R()*TAU,R.range(.5,1),R.pick(GREENS))}mapShapes.push({x:lx,z:lz,w:32,d:30,c:'#3d8fb0',round:1});places.push({name:'Mirror Lake',type:'park',x:cx,z:cz,y:.12})}
 if(which===1){ /* bandstand */
  const bx=x0+62,bz=z0+24;m.col(0xe6dfcf,MAT.MATTE).cyl(bx,0,bz,9,9,.55,32);platforms.push({x0:bx-6.4,z0:bz-6.4,x1:bx+6.4,z1:bz+6.4,y:.55});
  for(let k=0;k<8;k++){const a=(k+.5)/8*TAU,px=bx+Math.cos(a)*7.6,pz=bz+Math.sin(a)*7.6;m.col(0xf4efe2,MAT.MATTE).lathe(px,.55,pz,[[.45,0],[.3,.3],[.25,4],[.42,4.3]],14);addCircle(px,pz,.35,-1,5)}
  m.col(0x2f7d6c,MAT.ROOF).lathe(bx,4.8,bz,[[9,0],[8.4,.8],[6,2.4],[3,3.4],[.3,3.9]],32);m.col(0xd9b45a,MAT.METAL).sphere(bx,9,bz,.45);npcSpots.music=[{x:bx,z:bz,y:.55,yaw:0}];places.push({name:'Park bandstand',type:'park',x:bx,z:bz+12,y:.12})}
 for(let k=0;k<70;k++){const x=x0+R.range(7,79),z=z0+R.range(7,79);if(Math.abs(x-cx)<5||Math.abs(z-cz)<5)continue;if(which===0&&Math.hypot(x-x0-23,z-z0-23)<22)continue;if(which===1&&Math.hypot(x-x0-62,z-z0-24)<13)continue;
  const s=R.range(.8,1.45);prop(R()<.8?'tree':'pine',x,.1,z,R()*TAU,s,R()<.12?R.pick(BLOSSOM):R.pick(GREENS));addCircle(x,z,.3*s,-1,5)}
 for(let k=0;k<60;k++){const s=R()<.5?-1:1,t=R.range(8,78);const[x,z]=R()<.5?[cx+s*3.6,z0+t]:[x0+t,cz+s*3.6];prop('flowers',x,.12,z,R()*TAU,R.range(.7,1.2),R.pick([[.9,.3,.35],[.95,.75,.2],[.65,.4,.85],[.96,.95,.9]]))}
 for(let t=14;t<80;t+=16){for(const s of[-1,1]){prop('bench',cx+s*4.6,.12,z0+t,-s*Math.PI/2);addCircle(cx+s*4.6,z0+t,.6,-1,1.4)}}
}
function buildPlaza(i,j,R){
 const x0=blockX0(i),z0=blockX0(j),cx=x0+43,cz=z0+43,c=chunk(cx,cz),m=c.main;
 lotGround(i,j,0xd6cab2,MAT.TILE);streetFurniture(i,j,R,'plaza');
 m.col(0xe4dccb,MAT.MATTE).lathe(cx,.12,cz,[[14,0],[14,.9],[13,.9],[13,.3]],48);m.col(0x2a7f96,MAT.WATER).lathe(cx,.75,cz,[[13,0],[6,0],[.1,0]],48);
 m.col(0xe4dccb,MAT.MATTE).lathe(cx,.12,cz,[[4,0],[2,.6],[1.2,2.4],[4.6,3.2],[5,3.6],[4.5,3.6]],32);m.col(0x46a0b6,MAT.WATER).lathe(cx,3.5,cz,[[4.5,0],[1,0]],32);
 m.col(0xe4dccb,MAT.MATTE).lathe(cx,3.5,cz,[[1.2,0],[.6,1.6],[2.2,2.3],[2.4,2.7],[2.1,2.7]],24);
 /* bronze figure holding a ring */
 m.col(0x8a6a3a,MAT.METAL);m.lathe(cx,6,cz,[[.6,0],[.45,1],[.3,2],[.5,2.7],[.2,3.1],[.001,3.15]],18);m.sphere(cx,9.5,cz,.38);m.rod([cx-.3,8.5,cz],[cx-1.1,10.2,cz],.13);m.rod([cx+.3,8.5,cz],[cx+1.1,10.2,cz],.13);
 let p=null;for(let k=0;k<=28;k++){const a=k/28*TAU,q=[cx+Math.cos(a)*1.2,11+Math.sin(a)*1.2,cz];if(p)m.rod(p,q,.11,7);p=q}
 addCircle(cx,cz,14);
 const d=c.detail;d.col(0xbfe6f2,MAT.GLASS);for(let k=0;k<10;k++){const a=k/10*TAU;let q=[cx+Math.cos(a)*4.4,3.6,cz+Math.sin(a)*4.4];for(let s=1;s<=8;s++){const t=s/8,r=4.4+t*6,n=[cx+Math.cos(a)*r,3.6+t*3.2-t*t*6,cz+Math.sin(a)*r];c.glass.col(0xd8f4ff,MAT.GLASS).rod(q,n,.09*(1-t*.5),5);q=n}}
 for(const[sx,sz]of[[-1,-1],[1,-1],[1,1],[-1,1]]){for(let k=0;k<3;k++){const x=cx+sx*(22+k*6),z=cz+sz*30;prop('tree',x,.12,z,R()*TAU,1,R.pick(BLOSSOM));addCircle(x,z,.3)}prop('umbrella',cx+sx*28,.12,cz+sz*20,0,1,hex(R.pick(AWNING)));addCircle(cx+sx*28,cz+sz*20,.6,-1,2.5)
  const fx=cx+sx*34,fz=cz+sz*12;m.col(0xc7ccd2,MAT.METAL).cyl(fx,0,fz,.12,.08,11,8);m.col(R.pick(AWNING),MAT.MATTE).face([fx,9,fz],[fx+2.8,9.2,fz+.3],[fx+2.8,10.7,fz+.3],[fx,10.9,fz]);addCircle(fx,fz,.15)}
 mapShapes.push({x:cx,z:cz,w:28,d:28,c:'#3d8fb0',round:1});places.push({name:'Fountain Plaza',type:'plaza',x:cx,z:cz+19,y:.12});npcSpots.plaza=[{x:cx+17,z:cz+17,y:.12,yaw:0}]
}
function buildStadium(i,j,R){
 const x0=blockX0(i),z0=blockX0(j),cx=x0+43,cz=z0+43,c=chunk(cx,cz),m=c.main;
 lotGround(i,j,0x8e8d90,MAT.PAVE);streetFurniture(i,j,R,'stadium');
 m.col(0x3f8f45,MAT.GRASS).lathe(cx,.13,cz,[[27,0],[13,0],[.1,0]],48,1,.95);
 m.col(0xf2f4f2,MAT.MATTE);const ring=(r,y)=>{m.lathe(cx,y,cz,[[r+.25,0],[r,0]],48,1,.95)};ring(8,.15);ring(24,.15);m.box(cx,.14,cz,.25,.03,45);
 /* stands, open at the south gate */
 const seg=72,prof=[[29,.12,0x767b82],[29,1.6,0xc9433a],[32,3.4,0x2f5f9e],[35,5.4,0xe2b33c],[38,7.6,0x9aa0a8],[39.5,11,0xd8dce0],[40.5,.12,0]];
 for(let s=0;s<seg;s++){const a=s/seg*TAU,b=(s+1)/seg*TAU;if(Math.abs(angDiff((a+b)/2,Math.PI/2))<.26)continue;
  for(let k=0;k<prof.length-1;k++){const[r0,y0,col]=prof[k],[r1,y1]=prof[k+1];const P=(t,r,y)=>[cx+Math.cos(t)*r,y,cz+Math.sin(t)*r*.96];m.col(col,k===5?MAT.METAL:MAT.MATTE);m.face(P(a,r0,y0),P(b,r0,y0),P(b,r1,y1),P(a,r1,y1))}}
 for(let s=0;s<seg;s++){const a=(s+.5)/seg*TAU;if(Math.abs(angDiff(a,Math.PI/2))<.3)continue;for(const r of[30,33.5,37,39.5])addCircle(cx+Math.cos(a)*r,cz+Math.sin(a)*r*.96,1.7,-1,12)}
 for(const[sx,sz]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const x=cx+sx*36,z=cz+sz*34;m.col(0x8d949c,MAT.METAL).cyl(x,0,z,.6,.3,28,10);m.col(0x2e333b,MAT.METAL).rbox(x,29,z,5,2.6,.8,.2,2);for(let a=-2;a<=2;a++)for(let b=0;b<2;b++)m.col(0xfff4d8,MAT.LAMP).sphere(x+a*.9,28.4+b*1.1,z-sz*.45,.35);addCircle(x,z,.7)}
 signBoard(c.detail,cx,9,cz+39.6,14,2.6,'Harbor Stadium','#7a1f1f','#fff');c.detail.col(0x4a4f57,MAT.METAL);for(const s of[-1,1])c.detail.cyl(cx+s*7.4,0,cz+39.5,.3,.3,10,8);
 mapShapes.push({x:cx,z:cz,w:80,d:76,c:'#c0564a',round:1});places.push({name:'Harbor Stadium',type:'stadium',x:cx,z:cz+44,y:.12});
}
let wheelMesh=null;const WHEEL={x:-300,y:25,z:828};
function buildCoast(){
 const R=rng(77);
 for(let x=-400;x<1000;x+=50){const c=chunk(x+25,828),m=c.main;m.col(0xb3a286,MAT.TILE);m.flat(x,807,x+50,850,.12);
  m.col(0x8b8780,MAT.BRICK).face([x,-6,850],[x+50,-6,850],[x+50,.12,850],[x,.12,850]);
  for(let q=x+4;q<x+50;q+=10){prop('palm',q,.12,843,R()*TAU,R.range(.85,1.2),R.pick(GREENS));addCircle(q,843,.3)}
  if(Math.abs(x+25-150)>40){m.col(0xd5d9de,MAT.METAL);m.rod([x,1.1,849.6],[x+50,1.1,849.6],.07,6);for(let q=x;q<x+50;q+=2.5)c.detail.col(0xd5d9de,MAT.METAL).rod([q,.12,849.6],[q,1.1,849.6],.045,5)}
  for(const t of[12,37]){prop('lamp',x+t,.12,812,0);lampPts.push([x+t,5.9,813.4]);addCircle(x+t,812,.2,-1,6);prop('bench',x+t+6,.12,846,0);addCircle(x+t+6,846,.6,-1,1.4)}}
 addBox(-400,849.7,143.5,851,-5,1.5);addBox(156.5,849.7,1000,851,-5,1.5);
 /* pier and lighthouse */
 {const c=chunk(150,900),m=c.main;m.col(0x9a7450,MAT.WOOD);m.box(150,-.14,903,12,.5,106);platforms.push({x0:144,z0:848,x1:156,z1:956,y:.12});
  m.cyl(150,-.39,968,16,16,.5,40);platforms.push({x0:139,z0:956,x1:161,z1:980,y:.11});
  for(let z=856;z<962;z+=9)for(const s of[-1,1]){m.col(0x5d4630,MAT.WOOD).cyl(150+s*5,-7,z,.35,.35,7,10,false)}
  m.col(0xe8e2d4,MAT.MATTE);for(const s of[-1,1]){m.rod([150+s*5.8,1.2,851],[150+s*5.8,1.2,954],.08,6);for(let z=851;z<=954;z+=3)c.detail.col(0xe8e2d4,MAT.MATTE).rod([150+s*5.8,.1,z],[150+s*5.8,1.2,z],.06,5);addBox(150+s*5.9-.2,850,150+s*5.9+.2,955,-3,3)}
  const lz=972;const prof=[[4,0],[3.6,6],[3.25,12],[2.9,18],[2.6,24]];for(let k=0;k<4;k++){m.col(k%2?0xf2efe8:0xc0392b,MAT.MATTE).lathe(150,.1,lz,[prof[k],prof[k+1]],32)}
  m.col(0x2e333b,MAT.METAL).cyl(150,24.1,lz,3.5,3.5,.5,32);m.col(0xffe9a8,MAT.LAMP).cyl(150,24.6,lz,1.9,1.9,2.6,24,false);m.col(0xc0392b,MAT.METAL).lathe(150,27.2,lz,[[2.6,0],[1.6,1.3],[.2,2]],24);
  addCircle(150,lz,4.1);mapShapes.push({x:150,z:905,w:12,d:110,c:'#b08a5e'});places.push({name:'Lighthouse Pier',type:'pier',x:150,z:952,y:.12});npcSpots.pier=[{x:145.6,z:935,y:.12,yaw:-Math.PI/2}]}
 /* ferris wheel */
 {const c=chunk(WHEEL.x,WHEEL.z),m=c.main;m.col(0xf0f0ee,MAT.METAL);for(const sz of[-3,3])for(const sx of[-11,11]){m.rod([WHEEL.x+sx,0,WHEEL.z+sz*1.5],[WHEEL.x,WHEEL.y,WHEEL.z+sz],.45,10);addCircle(WHEEL.x+sx,WHEEL.z+sz*1.5,.7,-1,3)}
  m.rod([WHEEL.x,WHEEL.y,WHEEL.z-3.6],[WHEEL.x,WHEEL.y,WHEEL.z+3.6],.9,16);c.detail.at(WHEEL.x,0,WHEEL.z-8,Math.PI);signBoard(c.detail,0,3.4,0,9,2,'The Bay Wheel','#45206b','#ffd66b');c.detail.col(0x45206b,MAT.METAL).box(0,3.4,-.08,9.3,2.3,.1);c.detail.at();c.detail.col(0x8d949c,MAT.METAL);for(const s of[-1,1])c.detail.cyl(WHEEL.x+s*4.7,0,WHEEL.z-8,.14,.14,3.5,8);
  mapShapes.push({x:WHEEL.x,z:WHEEL.z,w:34,d:8,c:'#e58ab0'});places.push({name:'The Bay Wheel',type:'wheel',x:WHEEL.x,z:812,y:.12});
  const w=new MB();w.col(0xf4f1ea,MAT.METAL);for(const z of[-1.9,1.9]){for(const r of[20,17.5]){let p=null;for(let k=0;k<=64;k++){const a=k/64*TAU,q=[Math.cos(a)*r,Math.sin(a)*r,z];if(p)w.rod(p,q,.17,6);p=q}}for(let k=0;k<16;k++){const a=k/16*TAU;w.rod([0,0,z],[Math.cos(a)*20,Math.sin(a)*20,z],.1,5)}}
  for(let k=0;k<32;k++){const a=k/32*TAU;w.col(k%2?0xff5fa2:0x58d8ff,MAT.LAMP).sphere(Math.cos(a)*20,Math.sin(a)*20,2.2,.22)}
  wheelMesh=createMesh(w)}
 /* beach */
 for(let k=0;k<34;k++){const x=R.range(-800,-430),z=R.range(816,842);const h=terrainH(x,z);prop(k%3?'umbrella':'palm',x,h,z,R()*TAU,1,k%3?hex(R.pick(AWNING)):R.pick(GREENS));addCircle(x,z,k%3?.6:.3,-3,3)}
 places.push({name:'Sunset Beach',type:'beach',x:-600,z:826,y:0});
}
function buildSummit(){
 const cx=-150,cz=-1665,y=200,c=chunk(cx,cz),m=c.main,dm=c.detail;
 /* observatory: round room with a door to the south */
 const R=10,h=5.4,seg=44;
 m.col(0xc9bfae,MAT.PAVE).lathe(cx,y-.2,cz+8,[[30,0],[20,.02],[.1,.02]],40);
 for(let s=0;s<seg;s++){const a=s/seg*TAU,b=(s+1)/seg*TAU,mid=(a+b)/2,door=Math.abs(angDiff(mid,Math.PI/2))<.2;const P=(t,r,yy)=>[cx+Math.cos(t)*r,yy,cz+Math.sin(t)*r];
  const lo=door?y+3.5:y;m.col(0xe9e4d8,MAT.MATTE).face(P(a,R+.15,lo),P(b,R+.15,lo),P(b,R+.15,y+h),P(a,R+.15,y+h));m.col(0xd9d2c4,INT).face(P(a,R-.15,lo),P(b,R-.15,lo),P(b,R-.15,y+h),P(a,R-.15,y+h));
  if(!door)addCircle(cx+Math.cos(mid)*R,cz+Math.sin(mid)*R,.75,y-2,y+h)}
 m.col(0x7a5a40,IWOOD).lathe(cx,y+.05,cz,[[R,0],[5,0],[.1,0]],40);platforms.push({x0:cx-R,z0:cz-R,x1:cx+R,z1:cz+R+3,y:y+.05});
 m.col(0xd8dde4,MAT.METAL).lathe(cx,y+h,cz,[[R+.8,0],[R+.8,.5],[R,.6]],44);m.col(0x9fb6c9,MAT.METAL).sphere(cx,y+h+.5,cz,R,R*.82,R,40,14,.5,1);
 m.col(0x1a2432,MAT.GLASS);for(let k=0;k<12;k++){const a=k/12*Math.PI/2,b=(k+1)/12*Math.PI/2;const P=(t,o)=>[cx+o,y+h+.55+Math.sin(t)*R*.83,cz+Math.cos(t)*R*1.015];m.face(P(a,-.9),P(a,.9),P(b,.9),P(b,-.9))}
 m.col(0x2d3340,INT).lathe(cx,y+h-.02,cz,[[R-.1,0],[.1,.02]],40);
 for(let k=0;k<40;k++){const r=rng(k+3);const a=r()*TAU,d=Math.sqrt(r())*(R-1);dm.col(0xfff2c0,MAT.GLOW|INSIDE).sphere(cx+Math.cos(a)*d,y+h-.08,cz+Math.sin(a)*d,.05)}
 /* telescope */
 dm.col(0x4a5261,IMETAL).cyl(cx,y,cz-3,1.1,.6,1.2,20);dm.col(0xc9a35c,IMETAL).rod([cx,y+1.7,cz-1.4],[cx,y+4.2,cz-5.4],.5,18);dm.col(0x2a2f39,IMETAL).rod([cx,y+4.2,cz-5.4],[cx,y+4.55,cz-5.96],.62,18);dm.col(0x2a2f39,IMETAL).rod([cx,y+1.45,cz-1],[cx,y+1.7,cz-1.4],.18,8);addCircle(cx,cz-3,1.5,y-1,y+4);
 F.table(dm.at(0,y-.11,0),cx-6,cz+1,.9,0x6a4227);dm.at();addCircle(cx-6,cz+1,.9,y-1,y+2);signBoard(dm,cx,y+4.4,cz+R+.35,6.4,1.1,'Summit Observatory','#10203a','#cfe6ff');
 npcSpots.summit=[{x:cx+4,z:cz-1,y:y+.05,yaw:0}];rooms.push({x0:cx-R+1,x1:cx+R-1,z0:cz-R+1,z1:cz+R-1,y,h,name:'Summit Observatory',type:'obs',x:cx,z:cz,door:{x:cx,z:cz+R}});
 interacts.push({x:cx,z:cz-1,y,r:2.2,label:'Look through the telescope',act:'scope'});
 places.push({name:'Summit Observatory',type:'obs',x:cx+6,z:cz+22,y,enter:1});mapShapes.push({x:cx,z:cz,w:20,d:20,c:'#f2c14e',round:1});
 for(let k=0;k<26;k++){const a=Math.PI*(.95+k/25*1.1),px=cx+Math.cos(a)*30,pz=cz+8+Math.sin(a)*30;dm.col(0xd5d9de,MAT.METAL).rod([px,y-.3,pz],[px,y+1,pz],.08,6);addCircle(px,pz,.6,y-3,y+2)}
 for(const[px,pz]of[[cx-16,cz+14],[cx+16,cz+14]]){prop('bench',px,y-.18,pz,0);prop('lamp',px+2.5,y-.2,pz,0);lampPts.push([px+2.5,y+5.6,pz+1.4])}
 /* ranger cabin */
 const cy=PADS[1].y;makeRoom({x:-347,zf:-1284,y:cy,w:13,d:11,h:4.4,name:'Ranger Cabin',type:'cabin',col:0x8a5a36,mat:MAT.WOOD,inner:0xb98d62,upper:0,door:2.6});
 {const cc=chunk(-347,-1290);cc.main.col(0x4d6b45,MAT.ROOF);gable(cc.main,-347,cy+4.6,-1289.5,15.4,13.4,3.6,true);cc.main.col(0x7b736b,MAT.BRICK).rbox(-352.5,cy+6,-1292,1.1,4,1.1,.15,2);mapShapes.push({x:-347,z:-1290,w:13,d:11,c:'#f2c14e'})}
}
function buildRoads(){
 for(let i=0;i<17;i++){const p=-800+i*100;
  for(let j=0;j<16;j++){const a=-800+j*100+7,b=a+86;
   let m=chunk(p,a+43).main;m.col(0x53555c,MAT.ROAD);m.face([p-7,0,a],[p+7,0,a],[p+7,0,b],[p-7,0,b],[[-7,0],[7,0],[7,86],[-7,86]]);
   m=chunk(a+43,p).main;m.col(0x53555c,MAT.ROAD);m.face([a,0,p+7],[a,0,p-7],[b,0,p-7],[b,0,p+7],[[-7,0],[7,0],[7,86],[-7,86]])}
  for(let j=0;j<17;j++){const q=-800+j*100,m=chunk(p,q).main;m.col(0x53555c,MAT.ASPHALT);m.flat(p-7,q-7,p+7,q+7,0)}}
 /* outer kerb */
 for(let t=-800;t<800;t+=100){let m=chunk(t,-810).main;m.col(0xa19d96,MAT.PAVE).flat(t===0?7:t,-810,t===-100?-7:t+100,-807,.05);
  chunk(-810,t).main.col(0xa19d96,MAT.PAVE).flat(-810,t,-807,t+100,.05);chunk(810,t).main.col(0xa19d96,MAT.PAVE).flat(807,t,810,t+100,.05);
  if(t<-400)chunk(t,808).main.col(0xc8b797,MAT.TILE).flat(t,807,t+100,812,.06)}
}
function buildParked(){
 const R=rng(424);
 for(let i=0;i<17;i++){const p=-800+i*100;for(let j=0;j<16;j++){const a=-800+j*100+7;
   for(const s of[-1,1]){if(R()<.16)parkSpots.push({x:p+s*5.75,z:a+R.range(14,72),yaw:s<0?0:Math.PI});if(R()<.16)parkSpots.push({x:a+R.range(14,72),z:p+s*5.75,yaw:s<0?-Math.PI/2:Math.PI/2})}}}
}
function buildDistant(){
 const mb=new MB();const N=150;const ring=[];
 for(let i=0;i<=N;i++){const a=i/N*TAU,c=Math.cos(a),s=Math.sin(a),south=smooth(.1,.55,s);const n=ridged(c*5+20,s*5+20);const h=(120+430*n)*(1-south);ring.push([c,s,h])}
 for(let i=0;i<N;i++){const[c0,s0,h0]=ring[i],[c1,s1,h1]=ring[i+1];if(h0<4&&h1<4)continue;
  const P=(c,s,r,y)=>[c*r,y,s*r-500];mb.col([.34,.42,.45],MAT.TERRAIN);mb.face(P(c0,s0,7400,-10),P(c1,s1,7400,-10),P(c1,s1,8600,h1*1.5),P(c0,s0,8600,h0*1.5));
  mb.col(h0>330?[.82,.85,.9]:[.4,.45,.5],MAT.TERRAIN);mb.face(P(c0,s0,8600,h0*1.5),P(c1,s1,8600,h1*1.5),P(c1,s1,9400,h1*2.2),P(c0,s0,9400,h0*2.2))}
 return mb}
function buildSea(){const mb=new MB();mb.col([.1,.3,.4],MAT.WATER);for(let x=-12000;x<12000;x+=800)for(let z=840;z<4400;z+=712)mb.flat(x,z,x+800,z+712,-1.3);return mb}
function buildBillboards(){const R=rng(8),ads=[['Drive the Volt Arrow','#0b3c5d','#aef0ff'],['Kettle & Crumb · 7th Ave','#5b2a1a','#ffe2b8'],['Visit the Summit','#1f4d36','#f5f0c8'],['Ride the Bay Wheel','#4b1d63','#ffd66b'],['Nova Arcade · open late','#20103f','#7dfcff'],['Fresh buns daily','#8a2f20','#fff3d6']];
 ads.concat(ads).forEach((a,k)=>{const i=R.int(2,14),j=R.int(2,14),x=-800+i*100+(R()<.5?9:-9),z=-800+j*100+R.range(25,75),c=chunk(x,z);const d=c.main;d.col(0x3a3f47,MAT.METAL).cyl(x,0,z,.25,.2,7,8);d.rbox(x,8.6,z-.12,8.4,3.2,.2,.08,1);signBoard(d,x,8.6,z+.02,8,2.8,a[0],a[1],a[2]);addCircle(x,z,.3,-1,7)});
 const c=chunk(0,-830);c.main.col(0x2e5d43,MAT.METAL);for(const s of[-1,1])c.main.cyl(s*10,0,-826,.3,.3,7,10);c.main.rbox(0,7.4,-826,21,2.6,.4,.15,2);signBoard(c.main,0,7.4,-825.75,19,2.2,'Summit Road · Observatory 1.4 km','#1f5c40','#fff');addCircle(-10,-826,.4);addCircle(10,-826,.4)}

/* ================= outlying towns ================= */
function crane(x,z){const m=chunk(x,z).main;m.col(0xd9532b,MAT.METAL);for(const sx of[-9,9])for(const sz of[-6,6]){m.rod([x+sx,.12,z+sz],[x+sx,34,z+sz],.7,8);addCircle(x+sx,z+sz,.9,-1,34)}
 for(const sz of[-6,6])m.rod([x-9,34,z+sz],[x+9,34,z+sz],.8,8);m.rod([x,34,z-30],[x,34,z+40],.9,8);m.col(0x2f3b4c,MAT.METAL).rbox(x,36,z+4,5,3,6,.3,2)}
function gateSign(t,gx,gz,yaw){const d=chunk(gx,gz).detail;d.col(0x3a3f47,MAT.METAL).at(gx,0,gz,yaw);d.cyl(-5.5,0,0,.2,.2,6,8);d.cyl(5.5,0,0,.2,.2,6,8);signBoard(d,0,5,.02,11,2.4,'Welcome to '+t.n,'#1f3b57','#ffffff');d.at()}
function buildTowns(){
 for(const T of TOWNS){
  const{x:cx,z:cz,W,th}=T,R=rng(T.seed),n=W/50,x0=cx-W,z0=cz-W,rural=th==='farm'||th==='pine';
  const lot=(bx,bz,col,mat)=>chunk(bx+43,bz+43).main.col(col,mat).flat(bx+4,bz+4,bx+82,bz+82,.125);
  const BASE={port:[0x6e6e72,MAT.PAVE],old:[0xa68f7a,MAT.PAVE],sky:[0x4a4d56,MAT.PAVE],beach:[0xe6d9b4,MAT.TILE],farm:[0x86a653,MAT.GRASS],pine:[0x50803e,MAT.GRASS]}[th];
  chunk(cx,cz).main.col(BASE[0],BASE[1]).flat(x0,z0,cx+W,cz+W,.12);
  for(let i=0;i<=n;i++){const p=x0+i*100,q=z0+i*100,asph=!rural||i===n/2;
   let m=chunk(p,cz).main;m.col(asph?0x53555c:0x8d7d62,asph?MAT.ROAD:MAT.MATTE);m.face([p-7,.13,z0],[p+7,.13,z0],[p+7,.13,z0+2*W],[p-7,.13,z0+2*W],[[-7,0],[7,0],[7,2*W],[-7,2*W]]);
   m=chunk(cx,q).main;m.col(asph?0x53555c:0x8d7d62,asph?MAT.ROAD:MAT.MATTE);m.face([x0,.131,q+7],[x0,.131,q-7],[cx+W,.131,q-7],[cx+W,.131,q+7],[[-7,0],[7,0],[7,2*W],[-7,2*W]])}
  for(let t=-W+25;t<W;t+=50){for(const s of[-1,1]){
    let x=cx+s*8,z=cz+t,yaw=s>0?-Math.PI/2:Math.PI/2;prop('lamp',x,.12,z,yaw);addCircle(x,z,.2,-1,6);lampPts.push([x+Math.sin(yaw)*1.4,5.9,z+Math.cos(yaw)*1.4]);
    x=cx+t;z=cz+s*8;yaw=s>0?Math.PI:0;prop('lamp',x,.12,z,yaw);addCircle(x,z,.2,-1,6);lampPts.push([x+Math.sin(yaw)*1.4,5.9,z+Math.cos(yaw)*1.4])}}
  gateSign(T,cx+W-6,cz+14,Math.PI/2);gateSign(T,cx-W+6,cz-14,-Math.PI/2);gateSign(T,cx+14,cz-W+6,Math.PI);gateSign(T,cx-14,cz+W-6,0);
  const N=2*W/100;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
   const bx=x0+i*100+7,bz=z0+j*100+7,bcx=bx+43,bcz=bz+43,mid=i===N/2&&j===N/2,K=R();
   const quad=q=>[bx+4+19.5+(q%2)*39,bz+4+19.5+(q<2?39:0)];
   if(th==='port'){lot(bx,bz,0x7b7a7e,MAT.PAVE);
    if(mid){crane(bcx,bcz);crane(bcx+30,bcz-10)}
    else if(K<.35){warehouse(bx+24,bcz,30,R.range(50,66),R);warehouse(bx+63,bz+28,28,30,R);tank(bx+53,bz+64,7,R.range(8,15),R);tank(bx+71,bz+64,7,R.range(8,15),R)}
    else if(K<.8){const c=chunk(bcx,bcz);for(let xi=0;xi<7;xi++)for(let zi=0;zi<8;zi++){if(R()<.3)continue;const lv=R.int(0,2),x=bx+10+xi*10.5,z=bz+9+zi*9;c.main.col(R.pick([0xb8452f,0x2f6f9c,0x3e8a5c,0xd09a2a,0x7a7f88,0xe8e2d4]),MAT.METAL);for(let l=0;l<=lv;l++)c.main.rbox(x,.12+1.3+l*2.6,z,8,2.55,3.2,.12,1);addBox(x-4,z-1.6,x+4,z+1.6,-1,3+lv*2.6)}}
    else{warehouse(bcx,bz+24,62,30,R);for(let k=0;k<3;k++)tank(bx+20+k*22,bz+68,7,R.range(10,18),R)}}
   else if(th==='old'){lot(bx,bz,0xa68f7a,MAT.PAVE);
    if(mid){const c=chunk(bcx,bcz),m=c.main;m.col(0xc9b99c,MAT.MASONRY).rbox(bcx,13,bcz,14,26,14,.4,2);m.col(0xb98a6a,MAT.MASONRY).rbox(bcx,30,bcz,11,8,11,.3,2);m.col(0x8d4334,MAT.ROOF).lathe(bcx,34,bcz,[[8.5,0],[6,6],[.3,16]],4);addBox(bcx-7,bcz-7,bcx+7,bcz+7,-5,50);
     c.main.col(0x2a7f96,MAT.WATER).lathe(bcx+28,.2,bcz+20,[[9,0],[.1,0]],32);c.main.col(0xe4dccb,MAT.MATTE).lathe(bcx+28,.12,bcz+20,[[9.6,0],[9.6,.7],[9,.7]],32);addCircle(bcx+28,bcz+20,9.6,-1,1);
     signBoard(c.detail,bcx,18,bcz+7.1,6,5,'Stonebridge','#3a2a1a','#ffe7b0')}
    else{for(const s of[0,1]){let x=bx+6;while(x<bx+78){const w=Math.min(R.range(9,14),bx+80-x);if(w<7)break;rowHouse(x+w/2,s?bz+74:bz+12,w-.3,R.range(12,15),R,true);x+=w}}
     for(const s of[0,1]){let z=bz+22;while(z<bz+62){const d=Math.min(R.range(9,13),bz+64-z);if(d<7)break;rowHouse(s?bx+74:bx+12,z+d/2,R.range(12,14),d-.3,R,false);z+=d}}
     prop('tree',bcx,.12,bcz,0,1.5,R.pick(BLOSSOM));addCircle(bcx,bcz,.45)}}
   else if(th==='sky'){lot(bx,bz,0x555a64,MAT.PAVE);
    if(mid)tower(bcx,bcz,52,52,R,340);
    else if(K<.5)tower(bcx,bcz,R.range(42,56),R.range(42,56),R,R.range(110,280));
    else for(let q=0;q<4;q++){const[qx,qz]=quad(q);if(R()<.85)tower(qx,qz,R.range(27,33),R.range(27,33),R,R.range(70,200));else midrise(qx,qz,30,30,R,20,40)}}
   else if(th==='beach'){const shore=j===N-1;lot(bx,bz,shore?0xdcc590:0xe8dcb8,shore?MAT.WOOD:MAT.TILE);
    if(mid){tower(bcx,bcz,46,40,R,78)}
    else if(shore){for(let k=0;k<7;k++){const x=bx+8+k*11;prop('palm',x,.12,bz+14,R()*TAU,R.range(.9,1.25),R.pick(GREENS));addCircle(x,bz+14,.3);if(k%2){prop('umbrella',x,.12,bz+50,R()*TAU,1,hex(R.pick(AWNING)));addCircle(x,bz+50,.6,-1,2.5)}}}
    else if(K<.3){for(let q=0;q<4;q++){const[qx,qz]=quad(q);midrise(qx,qz,R.range(26,32),R.range(26,32),R,10,24)}}
    else{for(let k=0;k<3;k++){house(bx+17+k*26,bz+66,R,1);house(bx+17+k*26,bz+20,R,-1)}for(let k=0;k<8;k++){const x=bx+R.range(8,78),z=bz+R.range(34,52);prop('palm',x,.12,z,R()*TAU,R.range(.9,1.3),R.pick(GREENS));addCircle(x,z,.3)}}}
   else if(th==='farm'){const fields=[0xd9b84a,0x6f9a3c,0x5e4a35,0x8bb04a,0xc9a23a];
    if(mid){const c=chunk(bcx,bcz),m=c.main;lot(bx,bz,0x9ab45e,MAT.GRASS);m.col(0xf4efe2,MAT.MATTE).lathe(bcx,.12,bcz,[[5.5,0],[3.4,24]],18);m.col(0x8d4334,MAT.ROOF).lathe(bcx,24,bcz,[[4.4,0],[.2,5]],18);addCircle(bcx,bcz,5.5);
     m.col(0xe8e2d4,MAT.WOOD);for(let k=0;k<4;k++){const a=k*Math.PI/2+.3;m.rod([bcx,20,bcz-3.6],[bcx+Math.cos(a)*13,20+Math.sin(a)*13,bcz-3.6],.35,6)}
     signBoard(c.detail,bcx,3.4,bcz+5.6,5,1.4,'Willowmere Mill','#3a2a1a','#ffe7b0')}
    else if(K<.4){lot(bx,bz,0x8fb05a,MAT.GRASS);house(bx+22,bz+66,R,1);warehouse(bx+60,bz+30,26,24,R);tank(bx+70,bz+68,5,R.range(14,20),R);
     const c=chunk(bcx,bcz);for(let k=0;k<6;k++){const x=bx+R.range(10,76),z=bz+R.range(10,40);c.main.col(0xd9b84a,MAT.MATTE).cyl(x,.12,z,1,1,1.1,10);}for(let k=0;k<12;k++){prop('tree',bx+R.range(6,80),.12,bz+R.range(6,80),R()*TAU,R.range(.9,1.4),R.pick(GREENS))}}
    else{const col=R.pick(fields),m=chunk(bcx,bcz).main;lot(bx,bz,col,MAT.GRASS);m.col(col*.82|0,MAT.GRASS);for(let r=bz+8;r<bz+78;r+=7)m.flat(bx+6,r,bx+80,r+3.2,.13)}}
   else{ /* pine */
    const m=chunk(bcx,bcz).main;lot(bx,bz,0x4e7d3c,MAT.GRASS);
    if(mid){m.col(0x1a6070,MAT.WATER).lathe(bcx,.2,bcz,[[34,0],[10,0],[.01,0]],40,1,.9);m.col(0xc9b48a,MAT.MATTE).lathe(bcx,.12,bcz,[[36,0],[34.6,.15],[32,.1]],40,1,.9);addCircle(bcx,bcz,32,-1,2)}
    else if(K<.25){const c=chunk(bcx,bcz);c.main.col(0x6b4a2f,MAT.WOOD).rbox(bcx,5,bcz,34,10,20,.3,2);c.main.col(0x4d6b45,MAT.ROOF);gable(c.main,bcx,10,bcz,38,24,6,true);addBox(bcx-17,bcz-10,bcx+17,bcz+10,-5,16);signBoard(c.detail,bcx,6,bcz+10.2,10,2,'Pinecrest Lodge','#2a1d12','#ffe7b0')}
    else{for(let k=0;k<2;k++)house(bx+22+k*38,bz+(k?62:24),R,k?1:-1)}
    for(let k=0;k<(mid?14:34);k++){const x=bx+R.range(6,80),z=bz+R.range(6,80);if(mid&&Math.hypot(x-bcx,(z-bcz)/.9)<38)continue;prop('pine',x,.1,z,R()*TAU,R.range(.9,1.7),R.pick(PINES));addCircle(x,z,.4)}}
  }
  /* old town: perimeter wall with gates */
  if(th==='old'){const m=chunk(cx,cz).main;m.col(0xb7a58a,MAT.BRICK);const e=W+6,g=13;
   for(const[ax,az,bx_,bz_]of[[cx-e,cz-e,cx+e,cz-e],[cx-e,cz+e,cx+e,cz+e],[cx-e,cz-e,cx-e,cz+e],[cx+e,cz-e,cx+e,cz+e]]){const horiz=az===bz_;const c0=horiz?cx:cz;
    for(const[s0,s1]of[[(horiz?ax:az),c0-g],[c0+g,(horiz?bx_:bz_)]]){const L=s1-s0,mid_=(s0+s1)/2;const c=chunk(horiz?mid_:ax,horiz?az:mid_);
     if(horiz){c.main.box(mid_,5,az,L,10,3.5);addBox(s0,az-1.75,s1,az+1.75,-5,10)}else{c.main.box(ax,5,mid_,3.5,10,L);addBox(ax-1.75,s0,ax+1.75,s1,-5,10)}}}
   for(const[x,z]of[[cx-e,cz-e],[cx+e,cz-e],[cx+e,cz+e],[cx-e,cz+e]]){m.cyl(x,0,z,6,5.2,16,14);m.col(0x8d4334,MAT.ROOF).lathe(x,16,z,[[6.6,0],[.3,6]],14);m.col(0xb7a58a,MAT.BRICK);addCircle(x,z,6)}}
  /* beach pier */
  if(th==='beach'){const c=chunk(cx,cz+W+40),m=c.main;m.col(0x9a7450,MAT.WOOD).box(cx+60,-.14,cz+W+45,10,.5,90);platforms.push({x0:cx+55,z0:cz+W,x1:cx+65,z1:cz+W+90,y:.12});
   for(let z=cz+W+4;z<cz+W+88;z+=9)for(const s of[-1,1])m.col(0x5d4630,MAT.WOOD).cyl(cx+60+s*4.6,-7,z,.35,.35,7,10,false)}
  places.push({name:T.n,type:'town',x:cx+(th==='old'?-24:th==='beach'?-24:12),z:cz+(th==='farm'?-40:th==='pine'?55:60),y:.12});
 }
}

/* ================= cars ================= */
/* body profile: [z, bottom, top, halfWidth]  cabin profile: [z, roofY, roofHalfWidth] (belt follows body top) */
const CARS={
 vireo:{name:'Vireo GT',blurb:'Low sports coupe',L:4.5,R:.36,wz:[1.45,-1.35],tr:.86,top:58,acc:15,grip:8.5,paint:[0xc4202f,0x1f4fb5,0xf2b705,0x111216],style:'sport',
  body:[[-2.25,.42,.8,.55],[-2.1,.3,.95,.86],[-1.5,.24,.99,.98],[-.6,.22,.88,.93],[.4,.22,.84,.92],[1.3,.23,.82,.96],[1.9,.26,.68,.9],[2.2,.32,.52,.72],[2.28,.36,.46,.45]],
  cab:[[-1.55,1.0,.5],[-1.0,1.24,.6],[-.3,1.32,.62],[.25,1.28,.62],[1.0,.86,.6]]},
 volt:{name:'Volt Arrow',blurb:'Electric hypercar',L:4.6,R:.37,wz:[1.55,-1.4],tr:.9,top:72,acc:20,grip:10,paint:[0xbfc7d1,0x12d3cf,0xff5a1f],style:'aero',
  body:[[-2.3,.38,.86,.7],[-2.15,.24,.94,.98],[-1.4,.18,.96,1.05],[-.4,.18,.74,.94],[.7,.18,.7,.96],[1.55,.19,.72,1.03],[2.1,.21,.5,.9],[2.34,.24,.34,.55]],
  cab:[[-1.7,.96,.35],[-.9,1.16,.48],[-.1,1.2,.52],[.6,1.04,.52],[1.45,.7,.5]]},
 comet:{name:'Comet ’58',blurb:'Chrome-era cruiser',L:5,R:.38,wz:[1.6,-1.45],tr:.86,top:40,acc:8.5,grip:6,paint:[0x35b3a6,0xe8707a,0x7fb2e5,0xd9402f],two:0xf4ecd8,style:'retro',
  body:[[-2.5,.55,.98,.55],[-2.3,.4,1.08,.9],[-1.6,.34,1.08,.98],[-.5,.32,1,.98],[.6,.32,1,.98],[1.6,.34,1.04,.98],[2.2,.38,.96,.9],[2.45,.46,.82,.68],[2.52,.52,.72,.4]],
  cab:[[-1.45,1.04,.62],[-1.05,1.55,.66],[-.2,1.66,.68],[.55,1.58,.66],[1.05,1.02,.66]]},
 bumble:{name:'Bumble',blurb:'Bubble city car',L:2.9,R:.31,wz:[.92,-.9],tr:.72,top:30,acc:10,grip:9,paint:[0xffcc1f,0x7ad15a,0xff7aa8,0x62c8f0],style:'bubble',
  body:[[-1.45,.55,.85,.4],[-1.3,.36,1.02,.72],[-.8,.28,1.08,.82],[0,.26,1,.82],[.8,.28,.98,.82],[1.25,.34,.9,.7],[1.45,.48,.7,.4]],
  cab:[[-1.25,1.06,.55],[-.9,1.66,.56],[-.1,1.84,.56],[.55,1.66,.56],[1.02,1.0,.56]]},
 ridge:{name:'Atlas Ridge',blurb:'Mountain off-roader',L:4.6,R:.47,wz:[1.45,-1.4],tr:.93,top:44,acc:11,grip:7.5,offroad:1,paint:[0x3f6b3a,0xc2a36a,0x2e4a66,0x8c8f94],style:'suv',
  body:[[-2.3,.7,1.2,.75],[-2.2,.55,1.34,.98],[-1.4,.48,1.34,1.03],[0,.46,1.3,1.02],[1.3,.48,1.28,1.03],[2.05,.55,1.2,.98],[2.28,.65,1.05,.75]],
  cab:[[-2.2,1.36,.86],[-2.1,2.02,.86],[-.9,2.1,.86],[.45,2.04,.84],[1.05,1.3,.86]]},
 nightjar:{name:'Nightjar',blurb:'Executive sedan',L:5.1,R:.38,wz:[1.6,-1.55],tr:.9,top:50,acc:12,grip:8,paint:[0x0f1114,0x5a1a24,0x1b2a4a,0xe9eaec],style:'sedan',
  body:[[-2.55,.5,.82,.6],[-2.4,.34,1.0,.9],[-1.7,.28,1.04,.99],[-.5,.26,.98,.98],[.7,.26,.96,.98],[1.7,.28,.94,.98],[2.35,.34,.82,.88],[2.55,.44,.68,.55]],
  cab:[[-1.75,1.04,.62],[-1.0,1.5,.7],[-.1,1.55,.72],[.6,1.48,.7],[1.35,.98,.7]]},
 mule:{name:'Mule 250',blurb:'Workhorse pickup',L:5.3,R:.44,wz:[1.7,-1.6],tr:.92,top:42,acc:10,grip:6.5,offroad:1,paint:[0xd96a1d,0x9b2f25,0x2f6fa0,0xdfe2e4],style:'pickup',
  body:[[-2.65,.65,1.12,.85],[-2.55,.5,1.18,1.0],[-.6,.44,1.18,1.02],[.6,.44,1.18,1.02],[1.7,.46,1.2,1.03],[2.45,.52,1.08,.96],[2.65,.62,.95,.7]],
  cab:[[-.55,1.2,.86],[-.45,1.95,.86],[.35,2.0,.86],[.8,1.92,.82],[1.4,1.2,.86]]},
 cab:{name:'Checker Cab',blurb:'City taxi',L:4.7,R:.37,wz:[1.48,-1.42],tr:.88,top:44,acc:11,grip:8,paint:[0xf5c116],style:'taxi',
  body:[[-2.35,.52,.88,.6],[-2.2,.36,1.02,.9],[-1.5,.3,1.06,.97],[0,.28,1,.96],[1.5,.3,.98,.97],[2.15,.36,.86,.86],[2.35,.46,.72,.55]],
  cab:[[-1.7,1.06,.66],[-1.15,1.62,.72],[0,1.68,.74],[.6,1.6,.72],[1.25,1.0,.72]]},
 police:{name:'Interceptor',blurb:'Police cruiser',L:4.8,R:.38,wz:[1.52,-1.45],tr:.9,top:60,acc:16,grip:9,paint:[0x15181d],two:0xf2f3f5,style:'police',
  body:[[-2.4,.5,.86,.6],[-2.25,.34,1.02,.92],[-1.5,.28,1.05,.99],[0,.26,.98,.97],[1.5,.28,.96,.99],[2.2,.34,.82,.88],[2.4,.44,.68,.55]],
  cab:[[-1.6,1.04,.66],[-1.05,1.54,.72],[0,1.6,.73],[.55,1.5,.72],[1.25,.98,.72]]},
 scoop:{name:'Scoop Van',blurb:'Ice cream van',L:4.8,R:.4,wz:[1.55,-1.4],tr:.9,top:30,acc:7,grip:6.5,paint:[0xf7c6d9,0xbfeadd],two:0xfff6e8,style:'van',
  body:[[-2.4,.6,1.2,.8],[-2.25,.4,1.4,1.0],[0,.36,1.36,1.02],[1.5,.38,1.3,1.02],[2.25,.45,1.1,.95],[2.42,.55,.9,.6]],
  cab:[[-2.3,1.42,.9],[-2.15,2.45,.9],[0,2.55,.92],[1.3,2.4,.88],[2.05,1.2,.88]]},
};
function interp(P,z,e){if(z<=P[0][0])return P[0][e];const n=P.length;if(z>=P[n-1][0])return P[n-1][e];let i=0;while(z>P[i+1][0])i++;
 const a=P[Math.max(0,i-1)][e],b=P[i][e],c=P[i+1][e],d=P[Math.min(n-1,i+2)][e],h=P[i+1][0]-P[i][0],t=(z-P[i][0])/h;
 const m1=(c-a)/(P[i+1][0]-P[Math.max(0,i-1)][0]||1)*h,m2=(d-b)/(P[Math.min(n-1,i+2)][0]-P[i][0]||1)*h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*b+(t3-2*t2+t)*m1+(-2*t3+3*t2)*c+(t3-t2)*m2}
/* emit a grid surface with smooth normals, per-quad material chooser */
function surface(m,rows,paint){
 const I=rows.length,J=rows[0].length,N=[];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 for(let i=0;i<I;i++){N.push([]);for(let j=0;j<J;j++){const du=sub(rows[Math.min(I-1,i+1)][j],rows[Math.max(0,i-1)][j]),dv=sub(rows[i][(j+1)%J],rows[i][(j+J-1)%J]);
   let n=[du[1]*dv[2]-du[2]*dv[1],du[2]*dv[0]-du[0]*dv[2],du[0]*dv[1]-du[1]*dv[0]];const p=rows[i][j];let cy=0;for(const q of rows[i])cy+=q[1]/J;
   const out=n[0]*p[0]+n[1]*(p[1]-cy);const s=out<0?-1:1,l=Math.hypot(...n)||1;N[i].push([n[0]*s/l,n[1]*s/l,n[2]*s/l])}}
 for(let i=0;i<I-1;i++)for(let j=0;j<J;j++){const k=(j+1)%J;paint(i,j);
  const V=(a,b)=>{const p=rows[a][b],n=N[a][b];return m.v(p[0],p[1],p[2],n[0],n[1],n[2])};m.q(V(i,j),V(i+1,j),V(i+1,k),V(i,k))}
}
function capRing(m,ring,nz){let x=0,y=0,z=0;for(const p of ring){x+=p[0]/ring.length;y+=p[1]/ring.length;z+=p[2]/ring.length}
 const c=m.v(x,y,z+nz*.04,0,0,nz),b=m.n;for(const p of ring)m.v(p[0],p[1],p[2],0,0,nz);for(let i=0;i<ring.length;i++)m.tri(c,b+i,b+(i+1)%ring.length)}
const sgnPow=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
function buildCarMesh(d){
 const m=new MB(),P=d.body,z0=P[0][0],z1=P[P.length-1][0],NS=56,NR=32;
 const white=[1,1,1],two=d.two!==undefined?hex(d.two):null;
 const rows=[];for(let i=0;i<=NS;i++){const z=lerp(z0,z1,i/NS);let b=interp(P,z,1),t=interp(P,z,2),w=interp(P,z,3)*d.tr/.9;
  for(const wz of d.wz){const dz=Math.abs(z-wz),ar=d.R*1.22;if(dz<ar)b=Math.max(b,Math.min(t-.12,d.R+Math.sqrt(ar*ar-dz*dz)*.98-.02))}
  const ring=[],cy=(t+b)/2,hh=(t-b)/2;for(let j=0;j<NR;j++){const a=j/NR*TAU,c=Math.cos(a),s=Math.sin(a);ring.push([w*sgnPow(c,.45)*(s<0?.97:1),cy+hh*sgnPow(s,.5),z])}rows.push(ring)}
 surface(m,rows,(i,j)=>{const s=Math.sin((j+.5)/NR*TAU),z=lerp(z0,z1,i/NS);
  if(s<-.78)m.col(0x17191d,MAT.RUBBER);
  else if(d.style==='police'&&z>-1.0&&z<1.0&&s<.85)m.col(two,MAT.PAINT|0),m.m=MAT.METAL;
  else if(two&&d.style!=='police'&&s<-.1)m.col(two,MAT.METAL);
  else m.col(white,MAT.PAINT)});
 m.col(white,MAT.PAINT);capRing(m,rows[0],-1);capRing(m,rows[NS],1);
 /* greenhouse */
 const C=d.cab,a=C[0][0],b=C[C.length-1][0],CS=40,CR=28,rc=[];
 for(let i=0;i<=CS;i++){const z=lerp(a,b,i/CS),top=interp(C,z,1),tw=interp(C,z,2),belt=interp(P,z,2)-.08,bw=interp(P,z,3)*d.tr/.9*.93;
  const ring=[];for(let j=0;j<CR;j++){const t=j/CR*TAU,c=Math.cos(t),s=Math.sin(t),u=Math.max(0,s),h=Math.pow(u,.42);
   const w=lerp(bw,Math.min(bw,tw*d.tr/.9*1.08),h);ring.push([w*sgnPow(c,.5),s>=0?belt+Math.max(.02,top-belt)*h:belt-.06*Math.pow(-s,.5),z])}rc.push(ring)}
 const van=d.style==='van';
 surface(m,rc,(i,j)=>{const s=Math.sin((j+.5)/CR*TAU),z=lerp(a,b,(i+.5)/CS),f=(z-a)/(b-a);
  const roof=s>.93&&f>.2&&f<.76,pillar=Math.abs(f-.48)<.022||f<.07,sill=s<.22;
  if(roof||pillar||sill){if(two&&d.style!=='police'&&roof)m.col(two,MAT.METAL);else m.col(d.style==='police'?hex(0xf2f3f5):white,d.style==='police'?MAT.METAL:MAT.PAINT)}
  else if(van&&f<.62&&!(s>.3&&s<.85&&f>.15&&f<.55))m.col(two,MAT.METAL);
  else m.col(0x223446,MAT.GLASS)});
 m.col(0x223446,MAT.GLASS);capRing(m,rc[0],-1);capRing(m,rc[CS],1);
 /* lights, grille, bumpers, mirrors */
 const fw=interp(P,z1-.18,3)*d.tr/.9,fy=(interp(P,z1-.18,1)+interp(P,z1-.18,2))/2,rw=interp(P,z0+.18,3)*d.tr/.9,ry=(interp(P,z0+.18,1)+interp(P,z0+.18,2))/2;
 const round=d.style==='retro'||d.style==='bubble'||d.style==='suv';
 for(const s of[-1,1]){m.col(0xfff3cf,MAT.LAMP);m.sphere(s*fw*.68,fy+.07,z1-.13,round?.14:.2,round?.14:.07,.1,12,8);if(round){m.col(0xd8dde3,MAT.METAL);m.sphere(s*fw*.68,fy+.07,z1-.17,.18,.18,.1,12,8)}
  m.col(0xff2a22,MAT.GLOW);if(d.style==='retro'){m.sphere(s*rw*.82,ry+.2,z0+.04,.09,.12,.14,10,8)}else m.sphere(s*rw*.66,ry+.06,z0+.11,.24,.07,.1,12,8)
  const mz=interp(C,b,0)-.12,mw=interp(P,mz,3)*d.tr/.9;m.col(0x1b1e23,MAT.METAL).rod([s*mw*.92,interp(P,mz,2),mz],[s*(mw+.14),interp(P,mz,2)+.12,mz-.03],.028,5);m.col(white,MAT.PAINT).sphere(s*(mw+.18),interp(P,mz,2)+.14,mz-.03,.1,.08,.14,9,6);
  m.col(0xcfd4da,MAT.METAL);for(const hz of[-.45,.45]){const hx=interp(P,hz,3)*d.tr/.9;m.rbox(s*(hx+.004),interp(P,hz,2)-.17,hz,.04,.045,.2,.015,1)}}
 const chrome=d.style==='retro'||d.style==='taxi'||d.style==='sedan'||d.style==='van';
 m.col(chrome?0xdfe3e8:0x1b1e23,MAT.METAL);for(const[z,w,y]of[[z1-.1,fw,interp(P,z1-.1,1)+.04],[z0+.1,rw,interp(P,z0+.1,1)+.04]])m.rbox(0,y,z,w*1.72,.17,.26,.08,3);
 m.col(0x14161a,MAT.METAL).rbox(0,fy-.1,z1-.05,fw*.9,.17,.09,.04,2);m.col(0xaab0b8);for(let k=0;k<3;k++)m.rbox(0,fy-.15+k*.05,z1-.005,fw*.82,.012,.02,.005,1);
 m.col(0xf4f4ee,MAT.MATTE).rbox(0,ry-.1,z0+.03,.52,.15,.03,.01,1);m.col(0x50545c,MAT.METAL);for(const s of[-.55,.55])m.rod([s,interp(P,z0+.2,1)+.02,z0+.35],[s,interp(P,z0+.2,1)+.02,z0-.02],.07,9);
 if(d.style==='sport'){m.col(white,MAT.PAINT).rbox(0,1.17,-2.02,1.6,.06,.36,.03,2);m.col(0x1b1e23,MAT.METAL);for(const s of[-.55,.55])m.rbox(s,1.04,-2,.08,.24,.14,.03,1)}
 if(d.style==='aero'){m.col(0x46f0ff,MAT.LAMP);m.rbox(0,.9,z0+.06,1.5,.035,.05,.015,1);for(const s of[-1,1])m.rod([s*.98,.27,-1.0],[s*.95,.27,1.1],.025,5);m.col(0x14161a,MAT.METAL).rbox(0,1.1,-2.0,1.85,.045,.34,.02,2);for(const s of[-.7,.7])m.rbox(s,1,-2,.05,.2,.2,.02,1)}
 if(d.style==='retro'){for(const s of[-1,1]){m.col(white,MAT.PAINT);const x=s*.84;m.face([x,1.02,-1.3],[x,1.05,-2.3],[x+s*.04,1.42,-2.45],[x,1.08,-1.5]);m.col(0xdfe3e8,MAT.METAL).rod([s*.99,.72,-1.9],[s*.99,.72,1.9],.025,5)}m.sphere(0,1.1,z1-.3,.05,.08,.2,8,6)}
 if(d.style==='suv'){m.col(0x23262b,MAT.METAL);for(const s of[-.68,.68]){m.rod([s,2.2,-1.9],[s,2.2,.35],.04,6);for(const z of[-1.7,-.7,.2])m.rod([s,2.05,z],[s,2.2,z],.03,4)}for(const z of[-1.7,-.9,-.1])m.rod([-.68,2.2,z],[.68,2.2,z],.03,5);m.col(0x6d5a3c,MAT.MATTE).rbox(0,2.35,-1.1,1,.24,.8,.1,2);
  m.col(0xfff3cf,MAT.LAMP);for(const s of[-.45,-.15,.15,.45])m.sphere(s,2.18,.52,.09,.08,.07,8,6);m.col(0x17191d,MAT.RUBBER);let p=null;for(let k=0;k<=16;k++){const t=k/16*TAU,q=[Math.cos(t)*.34,1.18+Math.sin(t)*.34,z0-.14];if(p)m.rod(p,q,.14,8);p=q}m.col(0xaab0b8,MAT.METAL).sphere(0,1.18,z0-.14,.19,.19,.1,10,6)}
 if(d.style==='pickup'){m.col(white,MAT.PAINT);for(const s of[-1,1])m.rbox(s*.95,1.3,-1.6,.13,.34,1.95,.06,2);m.rbox(0,1.3,-2.55,1.9,.34,.13,.06,2);m.col(0x2a2d33,MAT.METAL).box(0,1.2,-1.6,1.76,.03,1.9);m.col(0x8b6239,MAT.WOOD).rbox(-.35,1.4,-1.5,.7,.42,.7,.06,2);m.col(0x2f7a58,MAT.METAL).cyl(.45,1.2,-1.9,.24,.24,.65,14);m.col(0x23262b,MAT.METAL);m.rod([-.75,1.2,-.65],[-.75,1.85,-.65],.05);m.rod([.75,1.2,-.65],[.75,1.85,-.65],.05);m.rod([-.75,1.85,-.65],[.75,1.85,-.65],.05)}
 if(d.style==='taxi'){m.col(0xfff0b0,MAT.LAMP).rbox(0,1.8,-.25,.8,.22,.3,.09,3);m.col(0x15161a,MAT.METAL);for(const s of[-1,1])for(let k=0;k<20;k++){const z=-1.3+k*.13;m.box(s*(interp(P,z,3)*d.tr/.9+.006),.74-(k%2)*.08,z,.012,.08,.13)}}
 if(d.style==='police'){m.col(0x1b1e23,MAT.METAL).rbox(0,1.63,-.2,1.2,.07,.32,.03,1);m.col(0x1b1e23,MAT.METAL);for(const s of[-.45,.45])m.rod([s,.45,z1+.04],[s,.95,z1+.04],.045);m.rod([-.45,.8,z1+.04],[.45,.8,z1+.04],.045);m.col(0xf2c94c,MAT.METAL);for(const s of[-1,1])m.sphere(s*.99,.75,.3,.03,.14,.14,10,8)}
 if(d.style==='van'){m.col(0xf7a8c4,MAT.MATTE).rbox(1.02,1.55,-.6,.5,.06,1.7,.02,1);m.col(0xd8a45c,MAT.MATTE).lathe(0,2.55,-.8,[[.04,0],[.34,.7]],14);m.col(0xf7b6cc).sphere(0,3.38,-.8,.4,.34,.4,14,10);m.col(0xfff2d0).sphere(0,3.72,-.8,.29,.27,.29,12,9);m.col(0xd92d3a).sphere(0,4,-.8,.09);signBoard(m,0,2.2,z0-.01-.0,1.4,.35,'SCOOP','#e2577f','#fff')}
 return createMesh(m)}
function buildWheelMesh(kind){
 const m=new MB();const tyre=[[.62,-.5],[.9,-.5],[1,-.3],[1,.3],[.9,.5],[.62,.5]];
 /* lathe around Y, then swung so the axle is X */
 const t=new MB();t.col(0x141519,MAT.RUBBER).lathe(0,0,0,tyre,24);
 if(kind==='retro'){t.col(0xf0ede4,MAT.MATTE).lathe(0,0,0,[[.62,.505],[.78,.51]],24);t.lathe(0,0,0,[[.62,-.505],[.78,-.51]],24)}
 t.col(kind==='sport'?0x2b2f36:0xcfd5dc,MAT.METAL).lathe(0,0,0,[[.62,-.5],[.58,-.2],[.62,.3],[.62,.5]],24);
 t.col(0x33373d,MAT.METAL).lathe(0,0,0,[[.6,-.15],[.01,-.14]],20);t.lathe(0,0,0,[[.6,.15],[.01,.14]],20);
 t.col(kind==='sport'?0xd8dde4:0xc5cbd3,MAT.METAL);for(const s of[-1,1]){t.sphere(0,s*.38,0,.17,.12,.17,12,6);const n=kind==='retro'||kind==='off'?0:kind==='sport'?5:7;for(let k=0;k<n;k++){const a=k/n*TAU;t.rod([Math.cos(a)*.12,s*.36,Math.sin(a)*.12],[Math.cos(a)*.6,s*.42,Math.sin(a)*.6],kind==='sport'?.075:.05,6)}
   if(kind==='retro')t.sphere(0,s*.36,0,.45,.13,.45,18,8);if(kind==='off'){t.sphere(0,s*.3,0,.4,.15,.4,14,8);for(let k=0;k<6;k++){const a=k/6*TAU;t.sphere(Math.cos(a)*.46,s*.34,Math.sin(a)*.46,.08,.08,.08,6,4)}}}
 if(kind==='off'){t.col(0x111215,MAT.RUBBER);for(let k=0;k<20;k++){const a=k/20*TAU;t.rod([Math.cos(a)*.99,-.42,Math.sin(a)*.99],[Math.cos(a+.08)*.99,.42,Math.sin(a+.08)*.99],.06,4)}}
 for(let i=0;i<t.n;i++){const o=i*9,f=t.f;m.r=t.u[o*4+32];m.g=t.u[o*4+33];m.b=t.u[o*4+34];m.m=t.u[o*4+35];m.v(f[o+1],-f[o],f[o+2],f[o+4],-f[o+3],f[o+5])}
 m.idx=t.idx;return createMesh(m)}
const carMeshes={},wheelMeshes={};
function initCarMeshes(){for(const k in CARS)carMeshes[k]=buildCarMesh(CARS[k]);for(const k of['sport','std','retro','off'])wheelMeshes[k]=buildWheelMesh(k)}
const cars=[];
function makeCar(type,x,z,yaw,mode,paint){const d=CARS[type];const c={type,d,x,z,y:ground(x,z),yaw,pitch:0,roll:0,vx:0,vz:0,steer:0,spin:0,mode,tint:hex(paint!==undefined?paint:d.paint[Math.floor(Math.random()*d.paint.length)]),path:[],wait:0};cars.push(c);return c}
/* ---- driving physics ---- */
function carCircles(c){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),h=c.d.L/2-.95;return[[fx*h,fz*h],[0,0],[-fx*h,-fz*h]]}
function driveCar(c,inp,dt){
 const d=c.d;let fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),vf=c.vx*fx+c.vz*fz;
 const onRoad=onPaved(c.x,c.z)||inT(c.x,c.z,6)||inAP(c.x,c.z)||(()=>{const n=nearRoad(c.x,c.z);return n&&n.d<9})();
 const top=d.top*(onRoad||d.offroad?1:.6),acc=d.acc*(onRoad||d.offroad?1:.75);
 if(inp.throttle>0){if(vf>-.8)vf+=acc*inp.throttle*Math.max(0,1-(vf/top)**2)*dt;else vf+=26*dt}
 else if(inp.throttle<0){if(vf>.8)vf-=28*dt;else vf=Math.max(vf+acc*.55*inp.throttle*dt,-12)}
 if(!inp.throttle)vf-=Math.sign(vf)*Math.min(Math.abs(vf),(1.2+Math.abs(vf)*.06)*dt);
 if(vf>top)vf-=(vf-top)*Math.min(1,dt*1.5);
 if(inp.brake&&!inp.throttle)vf-=Math.sign(vf)*Math.min(Math.abs(vf),9*dt);
 vf+=Math.sin(c.pitch)*(d.offroad?3:5)*dt;
 let vx=c.vx+(vf-(c.vx*fx+c.vz*fz))*fx,vz=c.vz+(vf-(c.vx*fx+c.vz*fz))*fz;
 const pl=c.mode==='player',maxSteer=(pl?.5:.6)/(1+Math.abs(vf)*(pl?.085:.055));c.steer+=(inp.steer*maxSteer-c.steer)*Math.min(1,dt*(pl?7:9));
 let yawRate=vf*Math.tan(c.steer)/(d.wz[0]-d.wz[1]);yawRate=clamp(yawRate,pl?-1.8:-2.1,pl?1.8:2.1)*(inp.brake?1.45:1);c.yaw-=yawRate*dt;
 fx=Math.sin(c.yaw);fz=Math.cos(c.yaw);const rx=-fz,rz=fx;let a=vx*fx+vz*fz,b=vx*rx+vz*rz;
 b*=Math.exp(-(inp.brake?1.3:d.grip)*dt);c.slide=Math.abs(b);c.vx=fx*a+rx*b;c.vz=fz*a+rz*b;
}
function moveCar(c,dt,player){
 const d=c.d;const steps=Math.max(1,Math.ceil(Math.hypot(c.vx,c.vz)*dt/.5));let impact=0;
 for(let s=0;s<steps;s++){
  const ox=c.x,oz=c.z;c.x+=c.vx*dt/steps;c.z+=c.vz*dt/steps;
  const h=ground(c.x,c.z,c.y+.2);
  if(h-c.y>(d.offroad?1.1:.8)*Math.max(.2,Math.hypot(c.x-ox,c.z-oz))+.3||h<-1.6){c.x=ox;c.z=oz;impact=Math.max(impact,Math.hypot(c.vx,c.vz));c.vx*=-.25;c.vz*=-.25;if(h<-1.6)c.splash=1;break}
  for(const[ax,az]of carCircles(c)){const r=collide(c.x+ax,c.z+az,.98,c.y+.3);if(r.hit){c.x=r.x-ax;c.z=r.z-az;const vn=c.vx*r.nx+c.vz*r.nz;if(vn<0){impact=Math.max(impact,-vn);c.vx-=r.nx*vn*1.25;c.vz-=r.nz*vn*1.25;c.vx*=.94;c.vz*=.94;
      if(Math.abs(ax)+Math.abs(az)>.1){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),side=(ax*fx+az*fz)>0?1:-1;c.yaw+=side*(r.nx*fz-r.nz*fx)*clamp(-vn*.012,0,.08)}}}}
  for(const o of cars){if(o===c)continue;const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>36||Math.abs(o.y-c.y)>2.5)continue;
   for(const[ax,az]of carCircles(c))for(const[bx,bz]of carCircles(o)){let ex=o.x+bx-c.x-ax,ez=o.z+bz-c.z-az;const q=Math.hypot(ex,ez);if(q<1.9&&q>1e-4){ex/=q;ez/=q;const push=(1.9-q)*.5;c.x-=ex*push;c.z-=ez*push;o.x+=ex*push;o.z+=ez*push;
       const rel=(c.vx-o.vx)*ex+(c.vz-o.vz)*ez;if(rel>0){impact=Math.max(impact,rel*.6);c.vx-=ex*rel*.65;c.vz-=ez*rel*.65;o.vx+=ex*rel*.6;o.vz+=ez*rel*.6;if(o.mode==='traffic')o.stun=2.5}}}}
 }
 c.spin+=(c.vx*Math.sin(c.yaw)+c.vz*Math.cos(c.yaw))/d.R*dt;
 settleCar(c,dt);return impact
}
function settleCar(c,dt){
 const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),f=c.d.wz[0],r=c.d.wz[1];
 const hf=ground(c.x+fx*f,c.z+fz*f,c.y+.4),hr=ground(c.x+fx*r,c.z+fz*r,c.y+.4),hl=ground(c.x+fz*.85,c.z-fx*.85,c.y+.4),hrr=ground(c.x-fz*.85,c.z+fx*.85,c.y+.4);
 const ty=(hf+hr)/2,k=Math.min(1,dt*14);c.y+=(ty-c.y)*k;c.pitch+=(-Math.atan2(hf-hr,f-r)-c.pitch)*k;c.roll+=(Math.atan2(hl-hrr,1.7)-c.roll)*k;
 /* compose() uses +pitch = nose down */
}
/* ---- traffic ---- */
const DIRS=[[0,1],[1,0],[0,-1],[-1,0]],LANE=3.2;
const nodeP=(i,j)=>[-800+i*100,-800+j*100];
function lanePoint(i,j,dir,along){const[x,z]=nodeP(i,j),[dx,dz]=DIRS[dir];return[x+dx*along-dz*LANE,z+dz*along+dx*LANE]}
function lightState(t,dir){const p=t%24,ns=dir%2===0;return ns?(p<10?2:p<12?1:0):(p>=12&&p<22?2:p>=22?1:0)}
function planTurn(c){
 const{i,j,dir}=c.node; /* arriving at (i,j) heading dir */
 let opts=[dir,dir,(dir+1)%4,(dir+3)%4].filter(d=>{const ni=i+DIRS[d][0],nj=j+DIRS[d][1];return ni>=0&&ni<=16&&nj>=0&&nj<=16});
 if(!opts.length)opts=[(dir+2)%4];const nd=opts[Math.floor(Math.random()*opts.length)];
 const a=lanePoint(i,j,dir,-9),b=lanePoint(i,j,nd,9);
 let ctl;if(nd===dir)ctl=[(a[0]+b[0])/2,(a[1]+b[1])/2];else if(nd===(dir+2)%4)ctl=[nodeP(i,j)[0]+DIRS[dir][0]*6,nodeP(i,j)[1]+DIRS[dir][1]*6];else ctl=DIRS[dir][0]===0?[a[0],b[1]]:[b[0],a[1]];
 c.path.push({x:a[0],z:a[1],stop:dir});for(let k=1;k<=6;k++){const t=k/6,u=1-t;c.path.push({x:u*u*a[0]+2*u*t*ctl[0]+t*t*b[0],z:u*u*a[1]+2*u*t*ctl[1]+t*t*b[1],turn:nd!==dir})}
 c.node={i:i+DIRS[nd][0],j:j+DIRS[nd][1],dir:nd}
}
function placeTraffic(c,px,pz,minD,maxD){
 for(let k=0;k<30;k++){const i=Math.floor(Math.random()*17),j=Math.floor(Math.random()*17),dir=Math.floor(Math.random()*4),ni=i+DIRS[dir][0],nj=j+DIRS[dir][1];if(ni<0||ni>16||nj<0||nj>16)continue;
  const[x,z]=lanePoint(i,j,dir,20+Math.random()*55),d=Math.hypot(x-px,z-pz);if(d<minD||d>maxD||cars.some(o=>o!==c&&Math.hypot(o.x-x,o.z-z)<9))continue;
  c.x=x;c.z=z;c.y=0;c.yaw=Math.atan2(DIRS[dir][0],DIRS[dir][1]);c.node={i:ni,j:nj,dir};c.path=[];c.speed=8;c.vx=c.vz=0;c.stun=0;c.wait=0;c.cruise=9+Math.random()*5;return true}return false}
function updateTraffic(c,dt,t,obstacles){
 if(c.stun>0){c.stun-=dt;c.x+=c.vx*dt;c.z+=c.vz*dt;const k=Math.exp(-4*dt);c.vx*=k;c.vz*=k;const r=collide(c.x,c.z,1.1,c.y+.3);c.x=r.x;c.z=r.z;c.speed=0;return}
 while(c.path.length<3)planTurn(c);
 let tgt=c.path[0],dx=tgt.x-c.x,dz=tgt.z-c.z,dist=Math.hypot(dx,dz);
 if(dist<1.2){c.path.shift();tgt=c.path[0];dx=tgt.x-c.x;dz=tgt.z-c.z;dist=Math.hypot(dx,dz)}
 let want=c.cruise;const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
 if(tgt.turn)want=6.5;
 if(tgt.stop!==undefined){const ls=lightState(t,tgt.stop);if(ls===0||(ls===1&&dist>5)){if(dist<22)want=Math.min(want,Math.max(0,(dist-1.5)*.8))}}
 {for(const o of obstacles){if(o===c||(c.wait>=7&&!o.me&&o!==player.car))continue;const ex=o.x-c.x,ez=o.z-c.z;if(Math.abs(ex)>16||Math.abs(ez)>16)continue;const f=ex*fx+ez*fz,s=Math.abs(ex*fz-ez*fx);if(f>0&&f<13&&s<2.3)want=Math.min(want,Math.max(0,(f-6.5)*1.3))}}
 if(c.wait>11)c.wait=0;
 if(want<1&&!(tgt.stop!==undefined&&lightState(t,tgt.stop)<2))c.wait+=dt;else if(want>=1&&c.wait<7)c.wait=0;else c.wait+=c.wait>=7?dt:0;
 c.speed=c.speed||0;c.speed+=clamp(want-c.speed,-16*dt,5*dt);
 if(dist>.01){const ty=Math.atan2(dx,dz);c.yaw+=angDiff(c.yaw,ty)*Math.min(1,dt*7)}
 const step=Math.min(dist,c.speed*dt);if(dist>.01){c.x+=dx/dist*step;c.z+=dz/dist*step}
 c.vx=fx*c.speed;c.vz=fz*c.speed;c.spin+=c.speed/c.d.R*dt;c.y=0;c.pitch=c.roll=0
}

/* ================= people ================= */
let parts={};
function initPeopleMeshes(){
 const mk=(n,f)=>{const m=new MB();m.col(0xffffff,MAT.TINT);f(m);const mesh=createMesh(m);parts[n]=new Batch(mesh,128)};
 mk('ball',m=>m.sphere(0,0,0,1,1,1,14,10));
 mk('skin',m=>{m.m=MAT.SKIN;m.sphere(0,0,0,1,1,1,16,12)});
 /* limb: hangs from origin down to y=-1, radius 1 at top */
 mk('limb',m=>m.lathe(0,0,0,[[.001,.09],[.7,.06],[1,-.04],[.93,-.45],[.74,-.93],[.55,-1.02],[.001,-1.04]],10));
 mk('torso',m=>m.lathe(0,0,0,[[.001,0],[.82,.02],[.78,.3],[.95,.62],[1,.8],[.82,.95],[.36,1.03],[.001,1.05]],16));
 mk('skirt',m=>m.lathe(0,0,0,[[.001,.02],[1,0],[.82,.35],[.6,.8],[.55,1],[.001,1.01]],18));
 mk('hair',m=>m.sphere(0,0,0,1,1,1,16,9,.47,1));
 mk('cyl',m=>m.cyl(0,0,0,1,1,1,16));
 mk('cone',m=>m.lathe(0,0,0,[[.001,0],[1,0],[.001,1]],18));
 mk('brim',m=>m.lathe(0,0,0,[[.001,0],[1,0],[.95,.05],[.55,.06],[.5,.4],[.38,.5],[.001,.52]],20));
 mk('guitar',m=>{m.m=MAT.TINT;m.sphere(0,0,0,.17,.2,.06,14,10);m.sphere(0,.2,0,.12,.13,.055,12,9);m.col(0x2a1c12,MAT.MATTE).sphere(0,.05,.058,.045,.045,.008,10,6);m.rbox(0,.55,0,.06,.6,.035,.012,1);m.rbox(0,.9,0,.1,.13,.04,.015,1)});
}
const SKINS=[0xf6d3b3,0xe8b48e,0xc98d63,0xa06a45,0x7a4b30,0xf1c7a0,0xd9a074];
const HAIRS=[0x1c1512,0x4a2f1d,0x8a5a2b,0xd8b46a,0xa0412d,0x2b2b33,0xc9c4bd];
const SHIRTS=[0xd9534f,0x3f7cac,0x5cae6e,0xf0b23c,0x7d5ba6,0xe9e6df,0x2f3540,0xe47aa0,0x2a9d8f,0xc96f3b];
const PANTS=[0x2d3748,0x4a5568,0x1f2430,0x6b5b45,0x355070,0x8a8d91,0xc2b291];
function randomLook(R){return{skin:R.pick(SKINS),hair:R.pick(HAIRS),style:R.pick(['short','short','long','bun','curly','bald','pony','mohawk']),shirt:R.pick(SHIRTS),pants:R.pick(PANTS),shoes:R.pick([0x22201e,0xefeae0,0x6b3f26,0xa63a34]),h:R.range(.9,1.1),w:R.range(.88,1.16),skirt:R()<.2,hat:R()<.18?R.pick(['cap','brim','beanie']):null,hatCol:R.pick(SHIRTS),pack:R()<.12?R.pick(SHIRTS):null,glasses:R()<.12}}
const _P=M4.new(),_L=M4.new(),_W=M4.new(),_J=M4.new(),_K=M4.new();
function part(type,parent,col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,lit=1){M4.compose(_L,x,y,z,ry,rx,rz,sx,sy,sz);M4.mul(_W,parent,_L);const c=hex(col);parts[type].add(_W,c[0],c[1],c[2],lit)}
function joint(out,parent,x,y,z,rx=0,ry=0,rz=0){M4.compose(_L,x,y,z,ry,rx,rz);return M4.mul(out,parent,_L)}
function drawPerson(p,t,lit){
 const L=p.look,sit=p.pose==='sit',ph=p.phase||0,mv=p.moving||0;
 const bob=mv?Math.abs(Math.cos(ph))*.045*mv:Math.sin(t*1.8+p.seed)*.006;
 M4.compose(_P,p.x,p.y+bob,p.z,p.yaw,p.fallen||0,0,L.h*L.w,L.h,L.h*L.w);
 const hipY=.92,sh=sit?-.4:0;
 /* legs */
 for(const s of[-1,1]){const sw=Math.sin(ph)*.65*mv*s;const hip=joint(_J,_P,s*.11,hipY+sh,0,sit?-1.45:-sw);
  part('limb',hip,L.pants,0,0,0,.092,.45,.092,0,0,0,lit);const knee=joint(_K,hip,0,-.45,0,sit?1.45:mv?Math.max(0,Math.cos(ph)*s)*.9*mv:0);
  part('limb',knee,L.skirt?L.skin:L.pants,0,0,0,.072,.43,.072,0,0,0,lit);part('ball',knee,L.shoes,0,-.43,.045,.08,.06,.145,0,0,0,lit)}
 if(L.skirt)part('skirt',_P,L.pants,0,.52+sh,0,.29,.46,.24,0,0,0,lit);
 /* torso */
 part('torso',_P,L.coat||L.shirt,0,.9+sh,0,.235,.58,.15,0,0,0,lit);if(L.coat)part('ball',_P,L.shirt,0,1.3+sh,.122,.062,.19,.035,0,0,0,lit);part('ball',_P,L.skirt?L.pants:L.pants,0,.93+sh,0,.19,.11,.135,0,0,0,lit);
 if(L.apron)part('ball',_P,L.apron,0,1.05+sh,.1,.17,.32,.07,0,0,0,lit);
 if(L.long)part('skirt',_P,L.coat,0,.55+sh,0,.235,.45,.165,0,0,0,lit);
 if(L.tie){part('ball',_P,L.tie,0,1.3+sh,.158,.028,.13,.012,0,0,0,lit)}
 if(L.bow){for(const s of[-1,1])part('ball',_P,L.bow,s*.045,1.44+sh,.11,.045,.028,.02,0,0,0,lit)}
 if(L.scarf)part('ball',_P,L.scarf,0,1.45+sh,0,.13,.06,.12,0,0,0,lit);
 if(L.pack){part('ball',_P,L.pack,0,1.22+sh,-.2,.17,.24,.12,0,0,0,lit)}
 if(L.badge)part('ball',_P,0xf2c94c,.1,1.34+sh,.135,.03,.035,.012,0,0,0,lit);
 /* arms */
 const wave=p.wave>0;
 for(const s of[-1,1]){const sw=Math.sin(ph)*.55*mv*s;let rx=sw,rz=s*.11,ex=-.18-mv*.2;
  if(L.guitar){rx=s<0?-.55:-.35;rz=s*.25;ex=s<0?-1.25+Math.sin(t*11)*.12:-1.1}
  if(L.gun&&s>0){rx=-1.45;rz=.05;ex=-.15}
  if(wave&&s<0){rz=-2.5+Math.sin(t*9)*.25;rx=0;ex=-.4}
  if(sit){rx=-.45;ex=-1}
  const sho=joint(_J,_P,s*.255,1.4+sh,0,rx,0,rz);part('limb',sho,L.coat||L.shirt,0,0,0,.064,.3,.064,0,0,0,lit);
  const el=joint(_K,sho,0,-.3,0,ex);part('limb',el,L.longSleeve||L.coat?L.coat||L.shirt:L.skin,0,0,0,.048,.28,.048,0,0,0,lit);part('skin',el,L.skin,0,-.31,0,.047,.062,.047,0,0,0,lit);
  if(L.gun&&s>0)part('cyl',el,0x1d1f24,0,-.43,0,.04,.13,.04,0,0,0,lit);
  if(L.cane&&s<0)part('cyl',el,0x5a3a22,0,-.95,.06,.018,.64,.018,0,0,0,lit);
  if(L.balloon&&s>0){part('cyl',el,0xdddddd,0,-.3,0,.005,1,.005,Math.PI,0,0,lit)}}
 /* head */
 const hd=joint(_J,_P,0,1.62+sh,0,L.guitar?Math.sin(t*3)*.1:0,p.look2||0,0);
 part('limb',hd,L.skin,0,-.07,0,.052,.09,.052,0,0,0,lit);
 part('skin',hd,L.skin,0,.045,0,.138,.16,.14,0,0,0,lit);
 const blink=(t*1.3+p.seed*7)%4<.09;
 for(const s of[-1,1]){part('ball',hd,0xfdfcf8,s*.048,.07,.122,.028,blink?.003:.02,.016,0,0,0,lit);part('ball',hd,0x241a14,s*.048,.07,.137,.013,blink?.003:.014,.008,0,0,0,lit);part('ball',hd,L.hair===0xc9c4bd?0xa9a49d:L.hair,s*.05,.108,.126,.032,.008,.012,0,0,s*-.08,lit);part('skin',hd,L.skin,s*.137,.045,0,.02,.036,.026,0,0,0,lit)}
 part('skin',hd,L.skin,0,.035,.14,.022,.028,.028,0,0,0,lit);part('ball',hd,0x9a4a44,0,-.022,.127,.038,p.talking&&Math.sin(t*14)>0?.018:.007,.012,0,0,0,lit);
 if(L.glasses){for(const s of[-1,1]){part('ball',hd,0x1d2228,s*.05,.07,.142,.038,.032,.004,0,0,0,lit);part('ball',hd,0x9fd0e8,s*.05,.07,.1445,.029,.024,.003,0,0,0,lit);part('ball',hd,0x241a14,s*.05,.07,.147,.011,.012,.002,0,0,0,lit)}part('ball',hd,0x1d2228,0,.078,.146,.02,.005,.004,0,0,0,lit)}
 if(L.beard){part('ball',hd,L.beard,0,-.055,.075,.1,.085,.075,0,0,0,lit);part('ball',hd,L.beard,0,.002,.132,.062,.018,.022,0,0,0,lit)}
 if(L.mustache)for(const s of[-1,1])part('ball',hd,L.mustache,s*.032,.004,.14,.042,.016,.018,0,0,s*-.3,lit);
 const hs=L.style;
 if(hs!=='bald'){
  if(hs!=='mohawk')part('hair',hd,L.hair,0,.065,-.012,.152,.16,.156,-.32,0,0,lit);
  if(hs==='long'){part('ball',hd,L.hair,0,-.02,-.08,.15,.2,.085,0,0,0,lit);for(const s of[-1,1])part('ball',hd,L.hair,s*.12,-.01,-.01,.045,.17,.07,0,0,0,lit)}
  if(hs==='bun')part('ball',hd,L.hair,0,.19,-.09,.08,.075,.08,0,0,0,lit);
  if(hs==='pony'){part('ball',hd,L.hair,0,.1,-.17,.06,.06,.06,0,0,0,lit);part('ball',hd,L.hair,0,-.02,-.2,.05,.13,.05,.3,0,0,lit)}
  if(hs==='curly')for(let k=0;k<11;k++){const a=k*2.4,r=.11;part('ball',hd,L.hair,Math.cos(a)*r*(1-k/22),.1+k*.011,Math.sin(a)*r*(1-k/22)-.025,.062,.062,.062,0,0,0,lit)}
  if(hs==='mohawk')for(let k=0;k<7;k++){const a=-.9+k*.38;part('ball',hd,L.hair,0,.06+Math.cos(a)*.17,Math.sin(a)*.15,.022,.07,.04,a,0,0,lit)}}
 const hc=L.hatCol||0x333333,ht=L.hat;
 if(ht==='cap'){part('hair',hd,hc,0,.11,-.005,.16,.13,.163,0,0,0,lit);part('ball',hd,hc,0,.125,.15,.09,.012,.09,.12,0,0,lit)}
 else if(ht==='brim')part('brim',hd,hc,0,.14,-.005,.24,.27,.24,-.12,0,0,lit);
 else if(ht==='beanie'){part('hair',hd,hc,0,.09,-.01,.162,.19,.165,-.2,0,0,lit);part('ball',hd,0xf2f2f2,0,.29,-.04,.04,.04,.04,0,0,0,lit)}
 else if(ht==='chef'){part('cyl',hd,0xffffff,0,.14,0,.115,.14,.115,0,0,0,lit);part('ball',hd,0xffffff,0,.31,0,.165,.09,.165,0,0,0,lit)}
 else if(ht==='police'){part('cyl',hd,0x1c2f55,0,.14,0,.155,.08,.155,0,0,0,lit);part('ball',hd,0x1c2f55,0,.22,0,.175,.035,.175,0,0,0,lit);part('ball',hd,0x111318,0,.14,.14,.1,.012,.075,.2,0,0,lit);part('ball',hd,0xf2c94c,0,.18,.155,.028,.032,.012,0,0,0,lit)}
 else if(ht==='helmet'){part('hair',hd,hc,0,.075,-.01,.175,.18,.19,0,0,0,lit);part('ball',hd,0xffffff,0,.25,-.01,.03,.012,.17,0,0,0,lit)}
 else if(ht==='paper'){part('cone',hd,0xffffff,0,.14,0,.13,.2,.13,0,0,0,lit);part('ball',hd,0xe2577f,0,.33,0,.03,.03,.03,0,0,0,lit)}
 if(L.phones){for(const s of[-1,1])part('ball',hd,L.phones,s*.155,.05,0,.04,.075,.065,0,0,0,lit);part('ball',hd,L.phones,0,.215,-.005,.14,.022,.035,0,0,0,lit)}
 if(L.band)part('cyl',hd,L.band,0,.11,-.006,.148,.038,.152,-.1,0,0,lit);
 if(L.guitar){part('guitar',_P,0xc9762f,.02,1.02+sh,.22,1,1,1,0,0,-1.15,lit)}
 if(L.flower)for(let k=0;k<7;k++)part('ball',_P,[0xe0465f,0xf2b134,0x9b5fc0,0xf6f0f0][k%4],-.2+Math.cos(k*1.7)*.07,1.1+sh+Math.sin(k*2.3)*.06,.22,.045,.045,.045,0,0,0,lit);
}

/* ---------- named characters ---------- */
const NAMED=[
 {id:'mira',name:'Mira',role:'Barista, Kettle & Crumb',spot:['cafe','Kettle & Crumb'],look:{skin:0xc98d63,hair:0x1c1512,style:'bun',shirt:0xe9e6df,pants:0x2f3540,shoes:0x22201e,h:.97,w:.95,apron:0x6b3f2a},
  lines:['Welcome in. The cinnamon buns are still warm.','Tables by the window get the morning sun.','If you meet Dr. Anika up the mountain, she runs on flat whites.'],
  job:{title:'Coffee for the summit',ask:'Dr. Anika has been up all night at the observatory. Could you drive this flat white up to her? Take Summit Road north.',to:'anika',reward:120,done:'You drove all the way up here with coffee? You have saved tonight’s observations.'}},
 {id:'tobias',name:'Old Tobias',role:'Pier fisherman',spot:['pier',0],look:{skin:0xe8b48e,hair:0xc9c4bd,style:'short',shirt:0x3b5f73,coat:0xf2c230,long:1,pants:0x3d4a3a,shoes:0x2b2a26,h:1.02,w:1.08,hat:'brim',hatCol:0xf2c230,beard:0xd8d4cc,longSleeve:1},
  lines:['Forty years on this pier and the fish still outsmart me.','That light behind me has never gone dark. Not once.','Best sunset in the bay is from the sand, west of here.']},
 {id:'zed',name:'Zed',role:'Street musician',spot:['music',0],look:{skin:0xa06a45,hair:0x2bd1a8,style:'mohawk',shirt:0x1f1f27,pants:0x5a2b3a,shoes:0xe9e6df,h:1.04,w:.93,guitar:1,scarf:0xd9534f},
  lines:['This one is called "Left Turn on a Red Evening".','The bandstand has the best echo in the city.','Nova at the arcade owes me a rematch.']},
 {id:'dunn',name:'Officer Dunn',role:'Meridian Bay Police',spot:['police',0],look:{skin:0xf1c7a0,hair:0x4a2f1d,style:'short',shirt:0x27446e,pants:0x1c2a45,shoes:0x15161a,h:1.06,w:1.1,hat:'police',badge:1,mustache:0x4a2f1d,longSleeve:1},
  lines:['Evening. Keep it between the lines out there.','The red lights are for traffic. I am pretending not to see how you drive.','Lost? Press M for the map.']},
 {id:'anika',name:'Dr. Anika Rao',role:'Astronomer',spot:['summit',0],look:{skin:0xa06a45,hair:0x1c1512,style:'long',shirt:0x6d5f85,coat:0xf4f4f2,long:1,pants:0x2d3748,shoes:0x3b2a20,h:.98,w:.96,glasses:1,longSleeve:1},
  lines:['Two hundred metres up and the city glow finally gives in.','Stay until night. Then try the telescope.','On a clear day you can see the lighthouse from here.']},
 {id:'pip',name:'Pip',role:'Ice cream seller',spot:['plaza',0],look:{skin:0xf6d3b3,hair:0xa0412d,style:'curly',shirt:0xf7a8c4,pants:0xf4f1ea,shoes:0xe2577f,h:.92,w:1.05,hat:'paper',apron:0xbfeadd},
  lines:['Mango, pistachio, or the mystery scoop?','The Scoop Van is mine. Please do not race it.','I sell more by the fountain than anywhere.'],
  job:{title:'Melting fast',ask:'Tobias ordered a mango cone and he is all the way out on the pier. Get there within 90 seconds, before it melts!',to:'tobias',reward:90,time:90,done:'Still frozen. Well, mostly. Tell Pip she is a legend.'}},
 {id:'odile',name:'Grandma Odile',role:'Head librarian',spot:['library','Odile Public Library'],look:{skin:0xe8b48e,hair:0xc9c4bd,style:'bun',shirt:0x7d5ba6,pants:0x4a4458,shoes:0x2b2028,h:.9,w:1.06,glasses:1,skirt:1,scarf:0xc9a35c,cane:1,longSleeve:1},
  lines:['Quiet voices, please. The books are napping.','I have read every map of this city. The mountain road is the pretty one.','Return it when you are done. No rush.']},
 {id:'rex',name:'Rex',role:'Dealer, Arrow Motors',spot:['showroom',0],look:{skin:0xd9a074,hair:0x1c1512,style:'short',shirt:0xf4f4f2,coat:0x27324a,pants:0x27324a,shoes:0x15161a,h:1.07,w:1.02,tie:0xc4202f,longSleeve:1},
  lines:['Every car on this floor is yours to try. Just bring it back shiny.','The Volt Arrow will do over 250. Legally, I never said that.','Walk up to any car and press F.'],
  job:{title:'Test drive',ask:'Take a car from my floor to the gate of Harbor Stadium in under 60 seconds. Show me what it can do.',to:'@stadium',reward:150,time:60,car:1,done:'Rex will hear about this. Nicely driven!'}},
 {id:'juno',name:'Juno',role:'Courier',spot:[-58,91.5],look:{skin:0x7a4b30,hair:0x1c1512,style:'pony',shirt:0xf0662e,pants:0x1f2430,shoes:0xefeae0,h:1,w:.92,hat:'helmet',hatCol:0x22a39f,pack:0x22a39f},
  lines:['Twelve drops before noon. A personal best is loading.','Sidewalks are faster. Do not tell Officer Dunn.','New in town? Start with the café right behind me.'],
  job:{title:'Special delivery',ask:'This parcel is for Grandma Odile at the library. I am swamped. Can you take it over?',to:'odile',reward:80,done:'My seed catalogue! Tell Juno thank you, dear.'}},
 {id:'vale',name:'Captain Vale',role:'Cab driver',spot:[-38,92],look:{skin:0xf1c7a0,hair:0x8a5a2b,style:'short',shirt:0x6b5b45,pants:0x2f3540,shoes:0x6b3f26,h:1.01,w:1.18,hat:'cap',hatCol:0x4a4a52,mustache:0x8a5a2b},
  lines:['Forty-one years behind the wheel and only nine fenders.','Traffic lights run the grid. Learn their rhythm.','The cab handles better than it looks.'],
  job:{title:'Ranger’s supplies',ask:'Bram up at the Ranger Cabin needs his supplies. It is halfway up Summit Road. Drive careful on the bends.',to:'bram',reward:140,done:'Coffee, rope and batteries. Perfect. You are a friend of the mountain now.'}},
 {id:'nova',name:'Nova',role:'Arcade owner',spot:['arcade','Nova Arcade'],look:{skin:0xf6d3b3,hair:0xff5fb0,style:'long',shirt:0x20103f,pants:0x2b2b35,shoes:0x7dfcff,h:.96,w:.94,phones:0x46e0ff},
  lines:['High score on the back cabinet is still mine.','We stay open until the sun comes up.','Zed thinks he can beat me at air hockey. Adorable.']},
 {id:'bram',name:'Bram',role:'Mountain ranger',spot:['cabin',0],look:{skin:0xd9a074,hair:0x4a2f1d,style:'short',shirt:0x4d6b45,pants:0x5c4a32,shoes:0x3b2a1c,h:1.1,w:1.16,hat:'brim',hatCol:0x6d5a3c,beard:0x5a3a22,longSleeve:1},
  lines:['Stick to the road on the steep side.','The Atlas Ridge goes where other cars give up.','Snow sits on the far peaks all year.']},
 {id:'lulu',name:'Lulu',role:'Florist, Petal & Stem',spot:['florist','Petal & Stem'],look:{skin:0x7a4b30,hair:0x2b1a12,style:'curly',shirt:0x5cae6e,pants:0xf0b23c,shoes:0x6b3f26,h:.95,w:1,apron:0x2a6b55,flower:1,skirt:1},
  lines:['Sunflowers came in this morning.','Every bench in the park deserves a neighbour with blooms.','Take your time. Smelling is free.']},
 {id:'okafor',name:'Mr. Okafor',role:'Museum curator',spot:['museum',0],look:{skin:0x7a4b30,hair:0x2b2b33,style:'bald',shirt:0xf4f1ea,coat:0x5a2f3f,pants:0x2d2430,shoes:0x2b1a12,h:1.05,w:1.05,glasses:1,bow:0xf0b23c,beard:0x3a3a40,longSleeve:1},
  lines:['The golden vessel is older than the city.','People walk around the teal knot twice. I count.','Art is patient. It waits for you to look.']},
 {id:'marco',name:'Chef Marco',role:'Marco’s Diner',spot:['diner','Marco’s Diner'],look:{skin:0xe8b48e,hair:0x1c1512,style:'short',shirt:0xffffff,pants:0x2f3540,shoes:0x22201e,h:1,w:1.22,hat:'chef',mustache:0x1c1512,scarf:0xd9534f,longSleeve:1},
  lines:['Sit, sit! Today the curry is singing.','My pancakes are the reason the night shift survives.','You look like someone who skipped breakfast.']},
 {id:'sunny',name:'Sunny',role:'Jogger',spot:[-200,4],jog:[[-204,-93],[-196,93]],look:{skin:0xc98d63,hair:0xd8b46a,style:'pony',shirt:0xc6f24e,pants:0x1f2430,shoes:0xff5a36,h:1.02,w:.9,band:0xff5a36},
  lines:['Can’t stop, heart rate!','Six laps of the park, every day.','Race you to the lake. Kidding. Mostly.']},
];
const people=[];
function initPeople(){
 let k=0;
 for(const n of NAMED){let s;if(typeof n.spot[0]==='string'){const a=npcSpots[n.spot[0]];s=a&&(a.find(q=>q.name===n.spot[1])||a[0]);if(s)s.used=1}else s={x:n.spot[0],z:n.spot[1],y:ground(n.spot[0],n.spot[1],1),yaw:0};
  if(!s){console.warn('no spot',n.id);continue}
  people.push({...n,x:s.x,y:s.y,z:s.z,yaw:s.yaw,home:s,named:1,seed:k++,phase:0,moving:0,li:0})}
 /* shopkeepers and patrons for places that have no named character */
 const R=rng(31);for(const key of['cafe','market','library','diner','arcade','gym','clinic','home']){const a=npcSpots[key]||[];for(const s of a){if(key==='home'||s.used)continue;people.push({x:s.x,y:s.y,z:s.z,yaw:s.yaw,look:randomLook(R),seed:k++,phase:0,moving:0,name:'Local',role:'Staff',lines:['Hi there, look around.','Nice day for a drive.'],named:0,still:1,home:s})}}
 for(let i=0;i<130;i++){const p={look:randomLook(R),seed:k++,phase:R()*9,moving:1,speed:R.range(1,1.7),ped:1,x:0,y:.12,z:0,yaw:0,name:R.pick(['Passer-by','Commuter','Tourist','Neighbour','Student']),role:'Out for a walk',li:0,
   lines:[R.pick(['Lovely day in the bay.','Have you ridden the Bay Wheel yet?','I hear the summit view is worth the drive.','Careful crossing, the cabs are quick.','The bakery in Old Town is the best.']),R.pick(['Enjoy the city!','Catch you around.','Mind the fountain spray.'])]};people.push(p);placePed(p,R()*300-150,R()*300-150,0,500,R)}
 const TN=['Local','Resident','Shopper','Visitor','Worker'];
 for(const T of TOWNS){const N=2*T.W/100,cnt=T.W>250?18:11;for(let i=0;i<cnt;i++){const p={look:randomLook(R),seed:k++,phase:R()*9,moving:1,speed:R.range(1,1.6),ped:1,tw:T,x:0,y:.12,z:0,yaw:0,name:R.pick(TN),role:'Lives in '+T.n,li:0,lines:[R.pick(['Welcome to '+T.n+'!','Not many visitors out here.','You came by the highway? Nice drive, isn’t it?']),R.pick(['Enjoy your stay.','Careful on the road.','Come back soon.'])]};
  p.bi=R.int(0,N-1);p.bj=R.int(0,N-1);p.s=R()*323;p.dir=R()<.5?1:-1;const q=pedPosT(T,p.bi,p.bj,p.s);p.x=q[0];p.z=q[1];p.yaw=q[2];people.push(p)}}
}
/* pedestrians walk a loop around one block's sidewalk */
function pedPos(i,j,s){const x0=blockX0(i)+2.6,z0=blockX0(j)+2.6,L=80.8;s=((s%(L*4))+L*4)%(L*4);const k=Math.floor(s/L),t=s-k*L;return k===0?[x0+t,z0,Math.PI/2]:k===1?[x0+L,z0+t,0]:k===2?[x0+L-t,z0+L,-Math.PI/2]:[x0,z0+L-t,Math.PI]}
function pedPosT(T,i,j,s){const x0=T.x-T.W+100*i+9.6,z0=T.z-T.W+100*j+9.6,L=80.8;s=((s%(L*4))+L*4)%(L*4);const k=Math.floor(s/L),t=s-k*L;return k===0?[x0+t,z0,Math.PI/2]:k===1?[x0+L,z0+t,0]:k===2?[x0+L-t,z0+L,-Math.PI/2]:[x0,z0+L-t,Math.PI]}
function placePed(p,px,pz,minD,maxD,R=Math.random){
 for(let n=0;n<20;n++){const ci=Math.floor((px+800)/100),cj=Math.floor((pz+800)/100),r=Math.ceil(Math.min(maxD,260)/100);const i=clamp(ci+Math.floor(R()*(r*2+1))-r,0,15),j=clamp(cj+Math.floor(R()*(r*2+1))-r,0,15),s=R()*323;
  const[x,z,yaw]=pedPos(i,j,s),d=Math.hypot(x-px,z-pz);if(n<19&&(d<minD||d>maxD))continue;p.bi=i;p.bj=j;p.s=s;p.dir=R()<.5?1:-1;p.x=x;p.z=z;p.yaw=yaw;p.ox=p.oz=0;return}}
function updatePeople(dt,t,px,pz){
 for(const p of people){
  if(p.wave>0)p.wave-=dt;
  const dx=px-p.x,dz=pz-p.z,d=Math.hypot(dx,dz);
  if(p.cop)continue;
  if(p.dead>0){p.dead-=dt;if(p.dead<=0){p.dead=0;p.hp=undefined;if(p.home){p.x=p.home.x;p.z=p.home.z;p.y=p.home.y}else if(p.ped&&!p.tw)placePed(p,px,pz,90,230)}continue}
  if(p.tw&&d>450)continue;
  /* hop out of the way of fast cars */
  if(d<220){for(const c of cars){if(c.mode==='parked')continue;const sp=Math.hypot(c.vx,c.vz);if(sp<3)continue;const ex=p.x-c.x,ez=p.z-c.z,q=Math.hypot(ex,ez);if(q<5.5&&Math.abs(c.y-p.y)<2&&ex*c.vx+ez*c.vz>0&&!(p.deaf===undefined?(p.deaf=Math.random()<.35):p.deaf)){const side=ex*c.vz-ez*c.vx>0?1:-1,nx=c.vz/sp*side,nz=-c.vx/sp*side;p.kx=nx*7;p.kz=nz*7;p.scared=1.2}}}
  if(p.scared>0){p.scared-=dt;const r=collide(p.x+p.kx*dt,p.z+p.kz*dt,.3,p.y);p.x=r.x;p.z=r.z;p.kx*=Math.exp(-4*dt);p.kz*=Math.exp(-4*dt);p.moving=1;p.phase+=dt*14;p.y=ground(p.x,p.z,p.y+.3);continue}
  if(p.ped){
   if(d>260&&!p.tw){placePed(p,px,pz,90,230);continue}
   if(p.talking){p.moving=0;continue}
   p.s+=p.speed*p.dir*dt;const[x,z,yaw]=p.tw?pedPosT(p.tw,p.bi,p.bj,p.s):pedPos(p.bi,p.bj,p.s);const ex=x-p.x,ez=z-p.z,q=Math.hypot(ex,ez);
   if(q>.25){const sp=Math.min(q,p.speed*1.5*dt);p.x+=ex/q*sp;p.z+=ez/q*sp;p.yaw+=angDiff(p.yaw,Math.atan2(ex,ez))*Math.min(1,dt*8)}else{p.x=x;p.z=z;p.yaw=p.dir>0?yaw:yaw+Math.PI}
   p.moving=1;p.phase+=dt*p.speed*4.4;p.y=.12;
   if(d<1.1&&d>.01){p.x-=dx/d*(1.1-d);p.z-=dz/d*(1.1-d)}
  }else if(p.jog&&!p.talking){const tgt=p.jog[p.jt||0],ex=tgt[0]-p.x,ez=tgt[1]-p.z,q=Math.hypot(ex,ez);if(q<1)p.jt=1-(p.jt||0);else{p.x+=ex/q*3.6*dt;p.z+=ez/q*3.6*dt;p.yaw+=angDiff(p.yaw,Math.atan2(ex,ez))*Math.min(1,dt*8)}p.moving=1.1;p.phase+=dt*11;p.y=.12}
  else{p.moving=0;
   if(d<7){p.yaw+=angDiff(p.yaw,Math.atan2(dx,dz))*Math.min(1,dt*4);if(d<5&&!p.greeted&&p.named){p.wave=1.6;p.greeted=1}}else{p.greeted=0;p.yaw+=angDiff(p.yaw,p.home.yaw)*Math.min(1,dt*2)}
   if(!p.jog&&(p.x!==p.home.x||p.z!==p.home.z)&&p.scared<=0){p.x+=(p.home.x-p.x)*Math.min(1,dt);p.z+=(p.home.z-p.z)*Math.min(1,dt);p.y=p.home.y}
  }
 }
}

/* ================= game ================= */
const $=id=>document.getElementById(id);
const QUALITY={low:{dpr:.75,shadow:1024,draw:900,detail:200},medium:{dpr:1.25,shadow:2048,draw:1500,detail:320},high:{dpr:2,shadow:2048,draw:2400,detail:450}};
let Q=QUALITY.medium,prog,sprog,dprog,sh0,sh1,props,terrainMeshes=[],seaMesh,distantMesh,beamMesh,gondolaMesh,emptyVAO;
let chunkList=[];
const player={x:-66,y:.12,z:91.4,yaw:Math.PI/2,vy:0,car:null,phase:0,moving:0,seed:99,look:{skin:0xd9a074,hair:0x3a2416,style:'short',shirt:0x1f8a8a,pants:0x2d3748,shoes:0xefeae0,h:1.02,w:1,longSleeve:1}};
const cam={yaw:Math.atan2(1,-.22),pitch:.22,mode:0,zoom:1,pos:[0,3,0],tgt:[0,1,0],idle:9,fov:1.08};
const state={t:0,tod:15.2,money:0,started:false,job:null,jobsDone:new Set(),dialog:null,map:false,waypoint:null,scope:0,wheel:null,muted:false,fade:0};
const keys={},touch={x:0,y:0,on:false};

/* ---------- build the world ---------- */
function buildRoofDeck(){
 const r=rooms.find(r=>r.type==='hotel');const x=r.x,z=r.z,y=r.y-.04+r.h+.3+140,c=chunk(x,z),m=c.main,d=c.detail,hw=11,hd=8;
 m.col(0x8d877c,MAT.TILE).flat(x-hw,z-hd,x+hw,z+hd,y+.06);platforms.push({x0:x-hw,z0:z-hd,x1:x+hw,z1:z+hd,y:y+.06});
 d.col(0xd8dde4,MAT.METAL);for(const[a,b,cc,e]of[[-hw,-hd,hw,-hd],[hw,-hd,hw,hd],[hw,hd,-hw,hd],[-hw,hd,-hw,-hd]]){d.col(0xd8dde4,MAT.METAL).rod([x+a,y+1.15,z+b],[x+cc,y+1.15,z+e],.07,8);const n=Math.round(Math.hypot(cc-a,e-b)/1.6);for(let i=0;i<=n;i++)d.rod([x+lerp(a,cc,i/n),y,z+lerp(b,e,i/n)],[x+lerp(a,cc,i/n),y+1.15,z+lerp(b,e,i/n)],.04,5);
  c.glass.col(0xbfe0ee,MAT.GLASS).box(x+(a+cc)/2,y+.6,z+(b+e)/2,Math.abs(cc-a)||.03,.95,Math.abs(e-b)||.03);addBox(x+Math.min(a,cc)-.15,z+Math.min(b,e)-.15,x+Math.max(a,cc)+.15,z+Math.max(b,e)+.15,y-1,y+4)}
 for(const s of[-1,1]){prop('bush',x+s*(hw-1.2),y,z-hd+1.2,0,1.1,GREENS[0]);prop('bush',x+s*(hw-1.2),y,z+hd-1.2,0,1,GREENS[1]);prop('bench',x+s*5,y+.06,z+hd-1.6,Math.PI)}
 d.col(0x3a4150,MAT.METAL).rbox(x,y+1.5,z-3,3.2,3,2.4,.3,3);d.col(0x8fd8ff,MAT.LAMP).rbox(x,y+1.4,z-1.78,1.4,2.4,.05,.02,1);addBox(x-1.6,z-4.2,x+1.6,z-1.8,y-1,y+4);
 interacts.push({x:r.x,z:r.z0+1.8,y:r.y,r:2.4,label:'Take the elevator to the sky deck',act:'up'});
 interacts.push({x,z:z-.6,y:y+.06,r:2,label:'Take the elevator down',act:'down'});
}
function carSetup(){
 const sr=rooms.find(r=>r.type==='showroom');
 [['volt',-8.2,0xff5a1f],['vireo',0,0x1f4fb5],['comet',8.2,0xe8707a]].forEach(([t,dx,col])=>{const c=makeCar(t,sr.x+dx,sr.z+1,0,'parked',col);c.y=sr.y;c.home=1;c.floor=1});
 makeCar('vireo',-54,94.3,Math.PI/2,'parked',0xc4202f).home=1;makeCar('ridge',-40,94.3,Math.PI/2,'parked',0x3f6b3a).home=1;makeCar('bumble',-82,94.3,Math.PI/2,'parked',0xffcc1f).home=1;
 makeCar('mule',-343,-1270,0,'parked').home=1;makeCar('ridge',-168,-1643,.6,'parked',0xc2a36a).home=1;makeCar('volt',346,-201,-Math.PI/2,'parked',0x12d3cf).home=1;makeCar('scoop',17,-6,0,'parked').home=1;
 const R=rng(12),pool=['vireo','volt','comet','bumble','ridge','nightjar','mule','cab','nightjar','bumble','comet','scoop'];
 for(const p of parkSpots){if(Math.hypot(p.x+60,p.z-94)<50)continue;const t=R.pick(pool);makeCar(t,p.x,p.z,p.yaw,'parked',R.pick(CARS[t].paint))}
 const tpool=['cab','cab','cab','police','nightjar','nightjar','vireo','comet','bumble','ridge','mule','scoop','volt'];
 for(let i=0;i<64;i++){const c=makeCar(tpool[i%tpool.length],0,0,0,'traffic');if(!placeTraffic(c,player.x,player.z,25,i<34?260:900))cars.pop()}
}
let gondolaBatch;
function makeGondola(){const m=new MB();m.col(0xffffff,MAT.PAINT).lathe(0,-2.6,0,[[.001,0],[1.2,.1],[1.45,.9],[1.4,1]],20);m.col(0x223446,MAT.GLASS).lathe(0,-1.6,0,[[1.4,0],[1.32,.8]],20);m.col(0xffffff,MAT.PAINT).lathe(0,-.8,0,[[1.55,0],[.9,.45],[.001,.6]],20);m.col(0xaab0b8,MAT.METAL).rod([0,0,-2],[0,0,2],.08).rod([0,0,0],[0,-.25,0],.08);return createMesh(m)}

async function buildWorld(){
 const step=async(p,msg,fn)=>{$('bar').style.width=p+'%';$('loadmsg').textContent=msg;await new Promise(r=>setTimeout(r,30));fn()};
 await step(5,'Raising the mountains',()=>{computeTerrain();buildTerrain();terrainMeshes=terrainChunks.map(createMesh)});
 await step(22,'Paving the streets',()=>{buildRoads();buildMountainRoad();for(const r of ROADS.slice(1))buildMountainRoad(r.S,1)});
 await step(34,'Building the city',()=>{for(let i=0;i<16;i++)for(let j=0;j<16;j++)buildBlock(i,j);buildTowns()});
 await step(56,'Opening the doors',()=>{buildCoast();buildSummit();buildBillboards();buildRoofDeck();
  interacts.push({x:WHEEL.x,z:WHEEL.z-10,y:.12,r:4,label:'Ride the Bay Wheel',act:'wheel'})});
 await step(68,'Planting forests',()=>{scatterNature();buildParked()});
 await step(78,'Uploading to your graphics card',()=>{
  props=makePropMeshes();
  for(const c of chunks.values()){
   const e={main:createMesh(c.main),detail:createMesh(c.detail),glass:createMesh(c.glass),inst:[],min:[c.i*CH,-10,c.j*CH],max:[(c.i+1)*CH,20,(c.j+1)*CH]};
   for(const mb of[c.main,c.detail,c.glass])if(mb.n)for(let k=0;k<3;k++){e.min[k]=Math.min(e.min[k],mb.min[k]);e.max[k]=Math.max(e.max[k],mb.max[k])}
   const M=M4.new();
   for(const type in c.inst){const list=c.inst[type];const b=new Batch(props[type],list.length);for(const[x,y,z,yaw,s,r,g,bb]of list){M4.compose(M,x,y,z,yaw,0,0,s,s,s);b.add(M,r,g,bb);e.max[1]=Math.max(e.max[1],y+10);e.min[1]=Math.min(e.min[1],y)}b.upload(gl.STATIC_DRAW);
    const lo=props[type+'Lo'];e.inst.push({type,near:b,far:lo?{mesh:lo,vao:makeVAO(lo,b.buf),n:b.n}:null})}
   chunkList.push(e)}
  chunks.clear();
  seaMesh=createMesh(buildSea());distantMesh=createMesh(buildDistant())});
 await step(88,'Waking the residents',()=>{initCarMeshes();initPeopleMeshes();carSetup();initPeople();initCrafts();gondolaMesh=makeGondola();
  const b=new MB();b.col(0xffd23a,23).lathe(0,0,0,[[1.3,0],[1.3,30],[1.3,90]],20);beamMesh=createMesh(b)});
 await step(96,'Drawing the map',()=>{drawBaseMap()});
 const atlasTex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,atlasTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlasCanvas);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.activeTexture(gl.TEXTURE0);
}

/* ---------- rendering ---------- */
const VP=M4.new(),PR=M4.new(),VW=M4.new(),IVP=M4.new(),LV0=M4.new(),LV1=M4.new(),TMP=M4.new(),TMP2=M4.new(),ID=M4.new();
let planes=[];
function setFrustum(m){planes=[[m[3]+m[0],m[7]+m[4],m[11]+m[8],m[15]+m[12]],[m[3]-m[0],m[7]-m[4],m[11]-m[8],m[15]-m[12]],[m[3]+m[1],m[7]+m[5],m[11]+m[9],m[15]+m[13]],[m[3]-m[1],m[7]-m[5],m[11]-m[9],m[15]-m[13]],[m[3]+m[2],m[7]+m[6],m[11]+m[10],m[15]+m[14]],[m[3]-m[2],m[7]-m[6],m[11]-m[10],m[15]-m[14]]]}
function visible(a,b){for(const p of planes)if(p[0]*(p[0]>0?b[0]:a[0])+p[1]*(p[1]>0?b[1]:a[1])+p[2]*(p[2]>0?b[2]:a[2])+p[3]<0)return false;return true}
const boxDist=(a,b,x,z)=>Math.hypot(Math.max(a[0]-x,0,x-b[0]),Math.max(a[2]-z,0,z-b[2]));
const sphereVis=(x,y,z,r)=>planes.every(p=>p[0]*x+p[1]*y+p[2]*z+p[3]>-r*Math.hypot(p[0],p[1],p[2]));
const CARM=M4.new(),WM=M4.new(),WL=M4.new();
function drawCar(c,wheels){
 if(c===player.car&&cam.mode===2&&!G_depth){drawInterior(c);return}
 const inside=c===player.car?state.insideRoom:c.home&&c.mode==='parked'&&roomAt(c.x,c.y,c.z);
 M4.compose(CARM,c.x,c.y,c.z,c.yaw,c.pitch,c.roll);setModel(CARM,[c.tint[0],c.tint[1],c.tint[2],inside?0:1]);drawMesh(carMeshes[c.type]);
 if(!wheels)return;const d=c.d,kind=d.style==='sport'||d.style==='aero'?'sport':d.style==='retro'?'retro':d.offroad?'off':'std',wm=wheelMeshes[kind],ww=d.offroad?.36:.28,tw=interp(d.body,0,3)*d.tr/.9-ww*.42;
 for(let i=0;i<2;i++)for(const s of[-1,1]){M4.compose(WL,s*tw,d.R,d.wz[i],i===0?-c.steer:0,c.spin%TAU,0,ww,d.R,d.R);M4.mul(WM,CARM,WL);setModel(WM,[1,1,1,inside?0:1]);drawMesh(wm)}}
function roomAt(x,y,z){for(const r of rooms)if(x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1&&y>r.y-1&&y<r.y+r.h)return r;return null}
function fillPeople(cx,cz,maxD,lit){
 for(const k in parts)parts[k].n=0;
 for(const p of people){const d=Math.hypot(p.x-cx,p.z-cz);if(p.dead>0||d>maxD||Math.abs(p.y-player.y)>60||!sphereVisOrShadow(p,d))continue;drawPerson(p,state.t,roomAt(p.x,p.y,p.z)?0:1)}
 if(!player.car&&!(cam.mode===2)&&!state.scope)drawPerson(player,state.t,state.insideRoom?0:1);
 for(const k in parts)parts[k].upload()}
const sphereVisOrShadow=(p,d)=>d<25||sphereVis(p.x,p.y+1,p.z,2.5);
function drawScene(depth,cx,cz,range,lod){
 /* static chunks */
 setModel(ID);
 for(const c of chunkList){const d=boxDist(c.min,c.max,cx,cz);if(d>range||!visible(c.min,c.max))continue;
  setModel(ID);
  if(c.main)drawMesh(c.main);
  if(c.detail&&d<(depth?120:Q.detail))drawMesh(c.detail);
  for(const i of c.inst){const small=i.type!=='tree'&&i.type!=='pine'&&i.type!=='palm'&&i.type!=='rock';
   if(small&&d>(depth?60:Q.detail))continue;
   if(i.far&&(d>(depth?90:lod))){gl.bindVertexArray(i.far.vao);gl.drawElementsInstanced(gl.TRIANGLES,i.far.mesh.count,gl.UNSIGNED_INT,0,i.far.n)}else i.near.draw()}
 }
}
function drawDynamic(depth,range){
 G_depth=depth;if(!depth){drawTracers();drawCrafts()}
 let n=0;for(const c of cars){const d=Math.hypot(c.x-cam.pos[0],c.z-cam.pos[2]);if(d>range||!sphereVis(c.x,c.y+1,c.z,4))continue;if(state.scope&&d>400)continue;drawCar(c,d<140);n++}
 for(const k in parts)parts[k].draw();
 /* ferris wheel */
 if(Math.hypot(WHEEL.x-cam.pos[0],WHEEL.z-cam.pos[2])<(depth?120:1600)){const a=state.t*.09;M4.compose(TMP,WHEEL.x,WHEEL.y,WHEEL.z,0,0,a);setModel(TMP);drawMesh(wheelMesh);
  for(let k=0;k<12;k++){const b=a+k/12*TAU;M4.compose(TMP,WHEEL.x+Math.cos(b)*18.8,WHEEL.y+Math.sin(b)*18.8,WHEEL.z);const col=hex([0xff5fa2,0x58d8ff,0xffd23a,0x7ad15a][k%4]);setModel(TMP,col);drawMesh(gondolaMesh)}}
}
let lampNear=new Float32Array(24),lampT=0;
function environment(){
 const a=(state.tod-6)/12*Math.PI,el=Math.sin(a);let sun=[Math.cos(a)*.75,el*.95,.5];const l=Math.hypot(...sun);sun=sun.map(v=>v/l);
 const night=1-smooth(-.12,.16,el),dusk=smooth(.55,.05,el)*(1-night);
 const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)),tri=(day,du,ni)=>mix(mix(day,du,dusk),ni,night);
 const light=night>.5?[-.4,.75,-.5].map(v=>v/.985):sun[1]<.08?[sun[0],.08,sun[2]]:sun;
 return{sun,light,night,
  zenith:tri([.075,.21,.56],[.09,.11,.3],[.004,.008,.028]),horizon:tri([.46,.63,.85],[.88,.38,.17],[.022,.036,.085]),
  sunCol:tri([1,.9,.7],[1.4,.6,.25],[.05,.06,.1]),sunLight:night>.5?[.1,.15,.3].map(v=>v*night):mix([2.05,1.9,1.65],[1.9,.9,.45],dusk).map(v=>v*(1-night*2)),
  ambSky:tri([.42,.5,.68],[.34,.26,.36],[.1,.135,.25]),ambGnd:tri([.27,.24,.2],[.2,.14,.11],[.065,.065,.09])}}
function lightMatrix(out,cx,cy,cz,dir,r){const tex=2*r/Q.shadow;cx=Math.round(cx/tex)*tex;cz=Math.round(cz/tex)*tex;const D=Math.max(500,r*2.5);
 M4.lookAt(TMP,[cx+dir[0]*D,cy+dir[1]*D,cz+dir[2]*D],[cx,cy,cz]);M4.ortho(TMP2,r,r,10,D*2+200);return M4.mul(out,TMP2,TMP)}
let frame=0;const R0=42,R1=240;
function render(){
 const e=environment();frame++;
 const ratio=Math.min(Math.min(devicePixelRatio||1,Q.dpr)*perf.scale,2880/Math.max(1,canvas.clientWidth)),W=Math.max(2,Math.floor(canvas.clientWidth*ratio)),H=Math.max(2,Math.floor(W*canvas.clientHeight/Math.max(1,canvas.clientWidth)));
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const fov=state.scope?.16:cam.fov;
 M4.perspective(PR,fov,W/H,state.scope?2:.3,16000);M4.lookAt(VW,cam.pos,cam.tgt,cam.up);M4.mul(VP,PR,VW);M4.invert(IVP,VP);
 const px=player.x,pz=player.z;
 fillPeople(px,pz,130);
 /* shadows */
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
 if(e.night<.99){
  const fx=player.x+Math.sin(cam.yaw)*18,fz=player.z+Math.cos(cam.yaw)*18;
  gl.useProgram(dprog.p);gl.uniform1f(dprog.u.uTime,state.t);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);
  const pass=(tg,mat,cx,cz,r,dyn)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,tg.f);gl.viewport(0,0,tg.size,tg.size);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(dprog.u.uVP,false,mat);setFrustum(mat);drawScene(true,cx,cz,r*1.6+40,0);if(dyn)drawDynamic(true,r*1.5)};
  lightMatrix(LV0,fx,player.y,fz,e.light,R0);pass(sh0,LV0,fx,fz,R0,true);
  if(frame%5===1||!state.lv1){state.lv1=1;lightMatrix(LV1,fx,player.y,fz,e.light,R1);pass(sh1,LV1,fx,fz,R1,false)}
  gl.disable(gl.POLYGON_OFFSET_FILL);
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 setFrustum(VP);
 /* sky */
 gl.depthMask(false);gl.useProgram(sprog.p);let u=sprog.u;
 const common=u=>{gl.uniform3fv(u.uSun,e.night>.5?e.light:e.sun);gl.uniform3fv(u.uZenith,e.zenith);gl.uniform3fv(u.uHorizon,e.horizon);gl.uniform3fv(u.uSunCol,e.sunCol);gl.uniform1f(u.uNight,e.night);gl.uniform1f(u.uTime,state.t);gl.uniform3fv(u.uCam,cam.pos)};
 common(u);gl.uniformMatrix4fv(u.uInv,false,IVP);gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);
 gl.useProgram(prog.p);u=prog.u;common(u);gl.uniform3fv(u.uSun,e.light);
 gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uL0,false,LV0);gl.uniformMatrix4fv(u.uL1,false,LV1);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sh0.t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sh1.t);gl.uniform1i(u.uS0,0);gl.uniform1i(u.uS1,1);gl.uniform1i(u.uAtlas,2);gl.activeTexture(gl.TEXTURE0);
 gl.uniform3f(u.uFocus,player.x+Math.sin(cam.yaw)*18,player.y,player.z+Math.cos(cam.yaw)*18);gl.uniform1f(u.uR0,R0);gl.uniform1f(u.uR1,R1);
 gl.uniform3fv(u.uAmbSky,e.ambSky);gl.uniform3fv(u.uAmbGnd,e.ambGnd);gl.uniform3fv(u.uSunLight,e.sunLight);gl.uniform1f(u.uFog,(state.scope?.00012:.00042)*(1500/Math.max(Q.draw,1200)));gl.uniform1f(u.uAlpha,1);
 if(e.night>.01&&(lampT-=1)<0){lampT=20;const near=lampPts.map(p=>[p,(p[0]-player.x)**2+(p[2]-player.z-Math.cos(cam.yaw)*10)**2]).filter(a=>a[1]<6000&&Math.abs(a[0][1]-player.y-5)<20).sort((a,b)=>a[1]-b[1]);
  for(let i=0;i<8;i++){const p=near[i]?near[i][0]:[0,-999,0];lampNear.set(p,i*3)}}
 gl.uniform3fv(u.uLamps,lampNear);
 const car=player.car;gl.uniform1f(u.uHead,car&&e.night>.3?1:0);if(car){const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw);gl.uniform3f(u.uHeadP,car.x+fx*2,car.y+.9,car.z+fz*2);const l=Math.hypot(1,.12);gl.uniform3f(u.uHeadD,fx/l,-.12/l,fz/l)}
 drawScene(false,cam.pos[0],cam.pos[2],state.scope?2600:Q.draw,state.scope?600:240);
 setModel(ID);for(const m of terrainMeshes)if(m&&visible(m.min,m.max)&&boxDist(m.min,m.max,cam.pos[0],cam.pos[2])<Q.draw+900)drawMesh(m);
 setModel(ID);drawMesh(distantMesh);drawMesh(seaMesh);
 drawDynamic(false,Math.min(Q.draw,420));
 /* transparent */
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(u.uAlpha,.13);setModel(ID);
 for(const c of chunkList)if(c.glass&&boxDist(c.min,c.max,cam.pos[0],cam.pos[2])<300&&visible(c.min,c.max))drawMesh(c.glass);
 const wp=targetPoint();if(wp){const d=Math.hypot(wp.x-player.x,wp.z-player.z);if(d>5){const s=clamp(d/120,.5,3);M4.compose(TMP,wp.x,wp.y,wp.z,0,0,0,s,1,s);setModel(TMP);drawMesh(beamMesh)}}
 gl.disable(gl.BLEND);gl.depthMask(true);
}
const perf={scale:1,acc:0,n:0};

/* ---------- simulation ---------- */
function targetPoint(){const j=state.job;if(j){if(j.to[0]==='@')return{x:350,y:.12,z:-206};const p=people.find(p=>p.id===j.to);return p?{x:p.x,y:p.y,z:p.z}:null}return state.waypoint}
function axis(){let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),y=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);if(touch.on){x=clamp(x+touch.x,-1,1);y=clamp(y+touch.y,-1,1)}return[x,y]}
function update(dt){
 state.t+=dt;state.tod=(state.tod+dt/40)%24;cam.idle+=dt;
 const[ix,iy]=state.dialog||state.map||state.wheel||state.scope?[0,0]:axis();
 const car=player.car;
 if(state.wheel){const w=state.wheel;w.t+=dt;const b=w.a0+state.t*.09;player.x=WHEEL.x+Math.cos(b)*18.8;player.y=WHEEL.y+Math.sin(b)*18.8-2.3;player.z=WHEEL.z;if(w.t>TAU/.09){endWheel()}}
 else if(car){
  const brake=!!(keys.Space||touch.brake);
  const cs=car.si||0,rate=!ix?3.5:(cs&&Math.sign(ix)!==Math.sign(cs)?6:2.2);car.si=cs+clamp(ix-cs,-rate*dt,rate*dt);driveCar(car,{throttle:iy,steer:car.si,brake},dt);const hit=moveCar(car,dt,true);if(hit>5){sfxBump(hit)}
  if(car.splash){car.splash=0;resetCar(car);toast('Splash. Your car was towed back to the road.')}
  player.x=car.x;player.y=car.y;player.z=car.z;player.yaw=car.yaw;
  if(cam.idle>(cam.mode===2?.5:1.1)&&Math.hypot(car.vx,car.vz)>1.5){const vf=car.vx*Math.sin(car.yaw)+car.vz*Math.cos(car.yaw);const want=car.yaw+(vf<-3&&cam.mode!==2?Math.PI:0);cam.yaw+=angDiff(cam.yaw,want)*Math.min(1,dt*(cam.mode===2?9:3.2));cam.pitch+=((cam.mode===2?.02:.2)-cam.pitch)*Math.min(1,dt*1.5)}
 }else if(player.craft){const k=player.craft;updateCraft(k,dt,ix,iy);if(player.craft){player.x=k.x;player.y=k.y;player.z=k.z;player.yaw=k.yaw}
 }else{
  const run=keys.ShiftLeft||keys.ShiftRight||(touch.on&&Math.hypot(touch.x,touch.y)>.9);const speed=run?8:3.4;
  const fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw);let mx=fx*iy-fz*ix,mz=fz*iy+fx*ix;const l=Math.hypot(mx,mz);
  if(l>.05){const k=Math.min(1,l);mx/=l;mz/=l;const nx=player.x+mx*speed*k*dt,nz=player.z+mz*speed*k*dt;const r=collide(nx,nz,.32,player.y);
   let X=r.x,Z=r.z;for(const c of cars){if((c.x-X)**2+(c.z-Z)**2>20||Math.abs(c.y-player.y)>2)continue;for(const[ax,az]of carCircles(c)){const dx=X-c.x-ax,dz=Z-c.z-az,d=Math.hypot(dx,dz);if(d<1.3&&d>.01){X=c.x+ax+dx/d*1.3;Z=c.z+az+dz/d*1.3}}}
   const h=ground(X,Z,player.y);if(h-player.y<.75&&h>-1.2){player.x=X;player.z=Z}
   player.yaw+=angDiff(player.yaw,Math.atan2(mx,mz))*Math.min(1,dt*12);player.moving=run?1.3:.85;player.phase+=dt*speed*(run?1.5:2.3);
  }else player.moving=Math.max(0,player.moving-dt*6);
  const g=ground(player.x,player.z,player.y);
  if(keys.Space&&player.y<=g+.02&&!state.dialog)player.vy=5.2;
  player.vy-=15*dt;player.y+=player.vy*dt;if(player.y<g||(player.vy<=0&&player.y-g<.3)){player.y=g;player.vy=0}
 }
 /* traffic */
 const obstacles=cars.filter(c=>Math.abs(c.x-player.x)<420&&Math.abs(c.z-player.z)<420);if(!car&&player.y<3)obstacles.push({x:player.x,z:player.z,me:1});
 for(const c of cars){if(c.mode==='traffic'){const d=Math.hypot(c.x-player.x,c.z-player.z);if(d>430&&Math.random()<dt*2){placeTraffic(c,player.x,player.z,170,380);continue}updateTraffic(c,dt,state.t,obstacles)}
  else if(c.mode==='parked'&&(Math.abs(c.vx)+Math.abs(c.vz)>.05)){moveCar(c,dt);c.splash=0;const k=Math.exp(-2.5*dt);c.vx*=k;c.vz*=k}}
 for(const k of crafts)if(k!==player.craft)idleCraft(k,dt);
 updatePeople(dt,state.t,player.x,player.z);combatUpdate(dt);
 state.insideRoom=roomAt(player.x,player.y,player.z);
 updateJob(dt);updateCamera(dt);
}
function updateCamera(dt){
 cam.up=null;
 if(player.craft&&!state.scope&&!state.wheel){craftCam(dt);return}
 const car=player.car,fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 if(state.scope){const a=state.t*.04;cam.pos=[-150,236,-1625];cam.tgt=[Math.sin(a)*260,25,-150+Math.cos(a)*180];return}
 if(state.wheel){cam.pos=[player.x+fx*.4,player.y+1.3,player.z+fz*.4];cam.tgt=[cam.pos[0]+fx*cp,cam.pos[1]-sp,cam.pos[2]+fz*cp];return}
 cam.fov+=((car&&cam.mode===2?1.3:1.08)-cam.fov)*Math.min(1,dt*6);
 const tx=player.x,ty=player.y+(car?1.5:1.55),tz=player.z;
 if(cam.mode===2&&car){const I=carInterior(car.type),a=Math.cos(car.yaw),b=-Math.sin(car.yaw),sn=Math.sin(car.yaw);cam.pos=[car.x+I.dx*a+I.eyeZ*sn,car.y+I.eyeY,car.z+I.dx*b+I.eyeZ*a];cam.tgt=[cam.pos[0]+fx*cp,cam.pos[1]-sp,cam.pos[2]+fz*cp];return}
 if(cam.mode===2){const h=car?.25:0,cx=car?Math.sin(car.yaw)*.1:fx*.12,cz=car?Math.cos(car.yaw)*.1:fz*.12;cam.pos=[tx+cx,ty+h+(car?.1:.05),tz+cz];cam.tgt=[cam.pos[0]+fx*cp,cam.pos[1]-sp+(car?.1:0),cam.pos[2]+fz*cp];return}
 const room=state.insideRoom;
 let dist=(car?[8,13][cam.mode]:[5,9][cam.mode])*cam.zoom;if(car)dist+=Math.min(3,Math.hypot(car.vx,car.vz)*.06);if(room)dist=Math.min(dist,car?7:4.4);
 let ok=dist;
 for(let d=.6;d<=dist;d+=.35){const x=tx-fx*cp*d,z=tz-fz*cp*d,y=ty+sp*d;
  if(room){if(room.type==='obs'?Math.hypot(x-room.x,z-room.z)>9.4:(x<room.x0+.35||x>room.x1-.35||z<room.z0+.35||z>room.z1-.35)){ok=d-.35;break}if(collideTall(x,z,y)){ok=d-.35;break}}
  else if(collide(x,z,.25,y).hit&&collideTall(x,z,y)){ok=d-.35;break}}
 ok=Math.max(.9,ok);cam.d=cam.d===undefined?ok:cam.d+(ok-cam.d)*Math.min(1,dt*(ok<cam.d?30:5));
 let y=ty+sp*cam.d+(cam.d<2?.2:0);const x=tx-fx*cp*cam.d,z=tz-fz*cp*cam.d;
 y=Math.max(y,(room?room.y:ground(x,z,player.y+1))+.45);if(room)y=Math.min(y,room.y+room.h-.3);
 cam.pos=[x,y,z];cam.tgt=(CB.gun&&!car)?[x+fx*cp*30,y-sp*30,z+fz*cp*30]:[tx+fx*(car?2:.5),ty+(car?.1:.05),tz+fz*(car?2:.5)];
}
function collideTall(x,z,y){const a=colGrid.get(Math.floor(x/HS)*10000+Math.floor(z/HS));if(!a)return false;for(const c of a){if(!c.box||y<c.y0||y>c.y1)continue;if(c.x1-c.x0<1&&c.z1-c.z0<1)continue;if(x>c.x0-.2&&x<c.x1+.2&&z>c.z0-.2&&z<c.z1+.2)return true}return false}

/* ---------- actions ---------- */
function nearestCar(){let best=null,bd=1e9;for(const c of cars){if(Math.abs(c.y-player.y)>2)continue;const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),dx=player.x-c.x,dz=player.z-c.z,f=clamp(dx*fx+dz*fz,-c.d.L/2,c.d.L/2),d=Math.hypot(dx-fx*f,dz-fz*f);if(d<bd){bd=d;best=c}}return bd<2.6?best:null}
function nearestPerson(){let best=null,bd=2.8;for(const p of people){if(p.cop||p.dead>0||Math.abs(p.y-player.y)>1.5)continue;let d=Math.hypot(p.x-player.x,p.z-player.z);if(p.named)d-=1.2;if(p.ped)d+=.6;if(d<bd){bd=d;best=p}}return best}
function nearestInteract(){for(const i of interacts)if(Math.hypot(i.x-player.x,i.z-player.z)<i.r&&Math.abs(i.y-player.y)<2)return i;return null}
function enterExit(){
 if(state.wheel){endWheel();return}
 if(player.craft){exitCraft();return}
 if(player.car){const c=player.car;if(Math.hypot(c.vx,c.vz)>9){toast('Slow down before getting out.');return}
  const sx=Math.cos(c.yaw),sz=-Math.sin(c.yaw);for(const[a,b]of[[1,0],[-1,0],[0,-1],[0,1]]){const x=a?c.x+sx*a*1.9:c.x+Math.sin(c.yaw)*b*(c.d.L/2+1),z=a?c.z+sz*a*1.9:c.z+Math.cos(c.yaw)*b*(c.d.L/2+1);const r=collide(x,z,.32,c.y);if(Math.hypot(r.x-x,r.z-z)<.15){player.x=x;player.z=z;break}player.x=c.x;player.z=c.z}
  player.y=ground(player.x,player.z,c.y+.5);player.car=null;c.mode='parked';c.steer=0;c.vx*=.3;c.vz*=.3}
 else{closeDialog();const c=nearestCar();if(!c){const k=nearestCraft();if(k)boardCraft(k);return}const stolen=c.mode==='traffic';player.car=c;c.mode='player';c.path=[];c.home=0;cam.idle=9;cam.d=undefined;toast(c.d.name+' · '+c.d.blurb+(stolen?' (the driver kindly lends it)':''))}
}
function interact(){
 if(state.dialog){advanceDialog();return}
 if(state.scope){state.scope=0;return}
 if(player.car)return;
 const p=nearestPerson(),it=nearestInteract();
 if(p&&(!it||p.named)){openDialog(p);return}
 if(!it)return;
 if(it.act==='up'||it.act==='down'){const o=interacts.find(i=>i.act===(it.act==='up'?'down':'up'));fade(()=>{player.x=o.x;player.z=o.z+(it.act==='up'?1:1.4);player.y=o.y;cam.d=undefined;cam.yaw=0;cam.pitch=.3});if(it.act==='up')toast('Sky deck, 146 metres up')}
 else if(it.act==='sleep'){fade(()=>{state.tod=(Math.floor(state.tod/6+1)*6+1)%24;toast('Good rest. It is now '+clock())})}
 else if(it.act==='scope'){state.scope=1;toast('The city through the telescope. Press E to step back.')}
 else if(it.act==='wheel'){const a=-Math.PI/2-state.t*.09;state.wheel={t:0,a0:a,back:[player.x,player.z]};cam.yaw=Math.atan2(.35,-1);cam.pitch=.15;toast('Enjoy the ride. Drag to look around, press F to hop off.')}
}
function endWheel(){const w=state.wheel;state.wheel=null;fade(()=>{},true);player.x=w.back[0];player.z=w.back[1];player.y=.12;player.vy=0;cam.d=undefined}
function fade(fn,now){const f=$('fade');if(now){fn();return}f.style.opacity=1;setTimeout(()=>{fn();f.style.opacity=0},350)}
function openDialog(p){
 document.exitPointerLock?.();
 p.talking=true;p.yaw=Math.atan2(player.x-p.x,player.z-p.z);state.dialog={p,lines:p.lines.slice(),i:0,offer:false};
 const j=state.job;
 if(j&&j.to===p.id){state.money+=j.reward;state.jobsDone.add(j.giver);state.dialog.lines=[j.done+' Here is $'+j.reward+'.'];state.job=null;sfxCoin()}
 else if(p.job&&!state.jobsDone.has(p.id)&&!state.job){state.dialog.lines=[p.lines[0],p.job.ask];}
 showDialog()}
function showDialog(){const d=state.dialog,p=d.p;$('dialog').hidden=false;$('dname').textContent=p.name;$('drole').textContent=p.role;$('dline').textContent=d.lines[d.i];
 d.offer=!!(p.job&&!state.jobsDone.has(p.id)&&!state.job&&d.i===d.lines.length-1&&d.lines[d.i]===p.job.ask);
 $('daccept').hidden=!d.offer;$('dnext').textContent=d.offer?'Not now':d.i<d.lines.length-1?'Next (E)':'Goodbye (E)'}
function advanceDialog(){const d=state.dialog;if(d.i<d.lines.length-1){d.i++;showDialog()}else closeDialog()}
function closeDialog(){if(state.dialog){state.dialog.p.talking=false;state.dialog=null;$('dialog').hidden=true}}
function acceptJob(){const d=state.dialog;if(!d||!d.offer)return;const p=d.p,j=p.job;state.job={...j,giver:p.id,left:j.time||0};state.waypoint=null;closeDialog();toast('Job accepted: '+j.title+'. Follow the gold beam.')}
function updateJob(dt){const j=state.job;if(j){if(j.time){j.left-=dt;if(j.left<=0){state.job=null;toast('Time ran out on “'+j.title+'”. Talk to them to try again.');return}}
  if(j.to==='@stadium'&&Math.hypot(player.x-350,player.z+206)<9){if(!j.car||player.car?.floor){state.money+=j.reward;state.jobsDone.add(j.giver);toast(j.done+' +$'+j.reward);state.job=null;sfxCoin()}}}
 else if(state.waypoint&&Math.hypot(player.x-state.waypoint.x,player.z-state.waypoint.z)<8){state.waypoint=null;toast('You have arrived.')}}
function farReset(c){if(Math.abs(c.x)<840&&Math.abs(c.z)<840)return false;const n=nearRoad(c.x,c.z);c.vx=c.vz=0;c.pitch=c.roll=0;c.splash=0;const t=TOWNS.find(t=>Math.abs(c.x-t.x)<t.W+20&&Math.abs(c.z-t.z)<t.W+20);if(t){const x0=t.x-t.W;c.x=x0+clamp(Math.round((c.x-x0)/100),0,t.W/50)*100-3.2;c.z=clamp(c.z,t.z-t.W+10,t.z+t.W-10);c.y=.12;c.yaw=0;return true}if(n&&n.d<150){const S=n.r.S,p=S[n.i],q=S[Math.min(n.i+2,S.length-1)],r=S[Math.max(n.i-2,0)],f=q===p?[p.x-r.x,p.z-r.z]:[q.x-p.x,q.z-p.z];c.x=p.x;c.z=p.z;c.y=p.y+.3;c.yaw=Math.atan2(f[0],f[1])}else c.y=ground(c.x,c.z,c.y+3)+.3;return true}
function resetCar(c){if(farReset(c))return;let best=null,bd=1e9;for(let i=0;i<17;i++){const p=-800+i*100;for(const[x,z,yaw]of[[p+LANE*(-1),clamp(c.z,-800,800),0],[clamp(c.x,-800,800),p+LANE,Math.PI/2]]){const d=Math.hypot(x-c.x,z-c.z);if(d<bd){bd=d;best=[x,z,yaw,0]}}}
 for(let i=4;i<roadS.length-2;i+=2){const a=roadS[i],b=roadS[i+1],d=Math.hypot(a.x-c.x,a.z-c.z);if(d<bd){bd=d;best=[a.x,a.z,Math.atan2(b.x-a.x,b.z-a.z),a.y]}}
 c.x=best[0];c.z=best[1];c.yaw=best[2];c.y=best[3];c.vx=c.vz=0;c.pitch=c.roll=0;cam.idle=9;cam.yaw=c.yaw}
/* nearest dry, unobstructed spot; also clear of other cars */
function clearSpot(x,z,y,pts,r,self){for(let d=0;d<=60;d+=2)for(let a=0;a<(d?24:1);a++){const X=x+Math.sin(a*TAU/24)*d,Z=z+Math.cos(a*TAU/24)*d,g=ground(X,Z,y+.3);
 if(g>-.6&&Math.abs(g-y)<2&&!pts.some(([i,j])=>collide(X+i,Z+j,r,g+.3).hit)&&!(self&&cars.some(o=>o!==self&&Math.hypot(o.x-X,o.z-Z)<6)))return[X,Z]}return[x,z]}
function travel(pl){closeDialog();toggleMap(false);state.scope=0;state.wheel=null;fade(()=>{
  if(player.craft){const k=player.craft;player.craft=null;homeCraft(k)}
  if(player.car){player.car.mode='parked';player.car.vx=player.car.vz=0;player.car=null}
  player.x=pl.x;player.z=pl.z;player.y=ground(pl.x,pl.z,pl.y+.3);player.vy=0;{const q=clearSpot(player.x,player.z,player.y,[[0,0]],1);player.x=q[0];player.z=q[1];player.y=ground(q[0],q[1],player.y+.3)}cam.yaw=pl.enter?Math.PI:Math.PI*.9;cam.pitch=.18;player.yaw=cam.yaw;cam.d=undefined;state.lv1=0;lampT=0;
  /* make sure there is a car nearby */
  if(!cars.some(c=>c.mode==='parked'&&Math.hypot(c.x-pl.x,c.z-pl.z)<30&&Math.abs(c.y-player.y)<3)){const spare=cars.find(c=>c.home&&c.mode==='parked'&&c.spare)||null;
   let x=pl.x+8,z=pl.z+5,yaw=Math.PI/2;if(Math.abs(pl.x)<800&&Math.abs(pl.z)<800){const line=Math.round((pl.z+800)/100)*100-800;z=line-5.75;x=pl.x+6}else if(pl.z<-850){x=pl.x+9;z=pl.z-2;yaw=0}
   const c=spare||makeCar(['vireo','volt','ridge','comet'][Math.floor(Math.random()*4)],x,z,yaw,'parked');c.spare=1;c.home=1;[x,z]=clearSpot(x,z,ground(x,z,player.y+1),carCircles({yaw,d:c.d}),1.1,c);c.x=x;c.z=z;c.yaw=yaw;c.y=ground(x,z,player.y+1)}
  toast(pl.name)})}

/* ---------- HUD ---------- */
let toastT=0;function toast(s){const t=$('toast');t.textContent=s;t.classList.add('on');toastT=3.6}
const clock=()=>{const h=Math.floor(state.tod),m=Math.floor((state.tod%1)*60/10)*10;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
function areaName(){if(state.insideRoom)return state.insideRoom.name;const{x,z,y}=player;{const tw=TOWNS.find(t=>Math.abs(x-t.x)<t.W+40&&Math.abs(z-t.z)<t.W+40);if(tw)return tw.n;const hn=nearRoad(x,z,1);if(hn&&hn.d<12)return'Meridian Highway';if(Math.abs(x)>1500&&z>-2500&&z<820)return'Open country'}if(y>100&&Math.abs(x-rooms.find(r=>r.type==='hotel').x)<16&&Math.abs(z)<200)return'Meridian Spire sky deck';if(z<-830)return z<-1500?'Summit ridge':'Summit Road';if(z>806)return x<-400?'Sunset Beach':'Harbor promenade';if(Math.abs(x)>815)return'Foothills';
 const i=Math.floor((x+800)/100),j=Math.floor((z+800)/100),sp=SPECIAL[i+','+j];if(sp)return{park:'Central Park',plaza:'Fountain Plaza',stadium:'Harbor Stadium'}[sp];return{downtown:'Downtown',suburb:'Maple Heights',oldtown:'Old Town',industrial:'Dockyards',midtown:'Midtown'}[districtOf(x,z)]}
let hudT=0;
function updateHUD(dt){
 if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('on');
 drawMini();
 if((hudT-=dt)>0)return;hudT=.12;
 $('area').textContent=areaName();$('clock').textContent=clock();$('money').textContent='$'+state.money;
 const j=state.job;$('job').hidden=!j;if(j){const t=targetPoint();$('jobtitle').textContent=j.title;$('jobinfo').textContent=Math.round(Math.hypot(t.x-player.x,t.z-player.z))+' m'+(j.time?' · '+Math.ceil(j.left)+' s left':'')+(j.car?' · in a car':'')}
 const car=player.car||player.craft;$('speedo').hidden=!car;if(car){$('kmh').textContent=Math.round(Math.hypot(car.vx,car.vz)*3.6);$('carname').textContent=car.d.name+(car.kind==='plane'?' · '+Math.max(0,Math.round(car.y))+' m · throttle '+Math.round(car.thr*100)+'%':'')}
 let pr='',key='';
 if(!state.dialog&&!state.wheel){
  if(state.scope){key='E';pr='Step back from the telescope'}
  else if(player.craft){key='F';pr=player.craft.kind==='plane'?'Land, stop, then get out':'Get out (next to a pier or the shore)'}
  else if(!car){const p=nearestPerson(),it=nearestInteract(),c=nearestCar()||nearestCraft();if(p&&(!it||p.named)){key='E';pr='Talk to '+p.name}else if(it){key='E';pr=it.label}if(c){const s=(c.kind==='plane'?'Fly the ':c.kind==='boat'?'Take the ':'Drive the ')+c.d.name;if(pr)pr+='   ·   F  '+s;else{key='F';pr=s}}}
 }else if(state.wheel){key='F';pr='Hop off the wheel'}
 $('prompt').hidden=!pr;if(pr){$('pkey').textContent=key;$('ptext').textContent=pr}
}

/* ---------- map ---------- */
const MX0=-6000,MZ0=-3000,MW=12000,MH=4200,MS=.4;const baseMap=document.createElement('canvas');baseMap.width=MW*MS;baseMap.height=MH*MS;
function drawBaseMap(){const g=baseMap.getContext('2d');const X=x=>(x-MX0)*MS,Z=z=>(z-MZ0)*MS;
 const step=12;for(let z=MZ0;z<MZ0+MH;z+=step)for(let x=MX0;x<MX0+MW;x+=step){const h=terrainH(x+6,z+6),hx=terrainH(x+18,z+6);const sh=clamp((h-hx)*2.2,-30,30);let c=h<-1.2?[52,112,140]:h>235?[228,233,238]:h>140?[138,124,100]:h>40?[84,112,72]:[112,142,86];if(z>808&&h>=-1.2&&h<1)c=[205,188,140];g.fillStyle=`rgb(${c.map(v=>v+(h<-1.2?0:sh)|0)})`;g.fillRect(X(x),Z(z),step*MS+1,step*MS+1)}
 g.fillStyle='#b9b4aa';g.fillRect(X(-808),Z(-808),1616*MS,1616*MS);g.fillRect(X(-400),Z(806),1400*MS,44*MS);
 for(let i=0;i<16;i++)for(let j=0;j<16;j++){const sp=SPECIAL[i+','+j],d=districtOf(blockX0(i)+43,blockX0(j)+43);g.fillStyle=sp==='park'?'#6f9e55':d==='suburb'?'#87a86a':d==='oldtown'?'#c3aa93':d==='industrial'?'#a5a4a6':'#c4c0b6';g.fillRect(X(blockX0(i)),Z(blockX0(j)),86*MS,86*MS)}
 g.fillStyle='#53565d';for(let i=0;i<17;i++){const p=-800+i*100;g.fillRect(X(p-7),Z(-807),14*MS,1614*MS);g.fillRect(X(-807),Z(p-7),1614*MS,14*MS)}
 g.strokeStyle='#4b4e55';g.lineWidth=13*MS;g.lineJoin='round';g.beginPath();roadS.forEach((p,i)=>i?g.lineTo(X(p.x),Z(p.z)):g.moveTo(X(p.x),Z(p.z)));g.stroke();g.strokeStyle='#f2c14e';g.lineWidth=1.2;g.stroke();
 g.lineCap='round';g.lineJoin='round';for(const r of ROADS.slice(1)){g.strokeStyle='#4b4e55';g.lineWidth=26*MS;g.beginPath();r.S.forEach((p,i)=>i?g.lineTo(X(p.x),Z(p.z)):g.moveTo(X(p.x),Z(p.z)));g.stroke();g.strokeStyle='#f2c14e';g.lineWidth=2;g.stroke()}
 for(const t of TOWNS){g.fillStyle=t.c;g.fillRect(X(t.x-t.W),Z(t.z-t.W),2*t.W*MS,2*t.W*MS);g.strokeStyle='#2b2f38';g.lineWidth=2;g.strokeRect(X(t.x-t.W),Z(t.z-t.W),2*t.W*MS,2*t.W*MS);g.fillStyle='#53565d';g.fillRect(X(t.x-t.W),Z(t.z)-3,2*t.W*MS,6);g.fillRect(X(t.x)-3,Z(t.z-t.W),6,2*t.W*MS)}
 for(const s of mapShapes){g.fillStyle=s.c;if(s.round){g.beginPath();g.ellipse(X(s.x),Z(s.z),s.w/2*MS,s.d/2*MS,0,0,TAU);g.fill()}else g.fillRect(X(s.x-s.w/2),Z(s.z-s.d/2),s.w*MS,s.d*MS)}
}
function drawMini(){const c=$('mini'),g=c.getContext('2d'),S=c.width,z=S/200*(player.car?.85:1.25);
 g.save();g.clearRect(0,0,S,S);g.beginPath();g.arc(S/2,S/2,S/2,0,TAU);g.clip();g.fillStyle='#34708c';g.fillRect(0,0,S,S);
 g.translate(S/2,S/2);const rot=cam.yaw+Math.PI;g.rotate(rot);g.scale(z/MS,z/MS);g.drawImage(baseMap,-(player.x-MX0)*MS,-(player.z-MZ0)*MS);g.restore();
 const toS=(x,zz)=>{const a=(x-player.x)*z,b=(zz-player.z)*z,co=Math.cos(rot),si=Math.sin(rot);return[S/2+a*co-b*si,S/2+a*si+b*co]};
 for(const p of people){if(!p.named||Math.hypot(p.x-player.x,p.z-player.z)>160)continue;const[x,y]=toS(p.x,p.z);g.fillStyle=p.job&&!state.jobsDone.has(p.id)&&!state.job?'#ffd23a':'#ffffff';g.strokeStyle='#14181f';g.lineWidth=2;g.beginPath();g.arc(x,y,4.5,0,TAU);g.fill();g.stroke()}
 const t=targetPoint();if(t){let[x,y]=toS(t.x,t.z);const dx=x-S/2,dy=y-S/2,l=Math.hypot(dx,dy),m=S/2-9;if(l>m){x=S/2+dx/l*m;y=S/2+dy/l*m}g.fillStyle='#ffd23a';g.strokeStyle='#14181f';g.lineWidth=2;g.beginPath();g.moveTo(x,y-8);g.lineTo(x+7,y);g.lineTo(x,y+8);g.lineTo(x-7,y);g.closePath();g.fill();g.stroke()}
 g.save();g.translate(S/2,S/2);g.rotate(player.yaw===undefined?0:angDiff(0,cam.yaw-(player.car?player.car.yaw:player.yaw)));g.fillStyle='#ff5a47';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(0,-10);g.lineTo(7,8);g.lineTo(0,4);g.lineTo(-7,8);g.closePath();g.fill();g.stroke();g.restore();
 const n=[S/2+Math.cos(rot-Math.PI/2)*(S/2-11),S/2+Math.sin(rot-Math.PI/2)*(S/2-11)];g.fillStyle='#14181f';g.beginPath();g.arc(n[0],n[1],9,0,TAU);g.fill();g.fillStyle='#fff';g.font='bold 11px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('N',n[0],n[1]+.5)}
function toggleMap(on){state.map=on===undefined?!state.map:on;$('mapwrap').hidden=!state.map;if(state.map){document.exitPointerLock?.();for(const k in keys)keys[k]=false;drawBigMap()}}
function drawBigMap(){const c=$('bigmap');c.width=baseMap.width;c.height=baseMap.height;const g=c.getContext('2d');g.drawImage(baseMap,0,0);const X=x=>(x-MX0)*MS,Z=z=>(z-MZ0)*MS;
 g.font='700 80px sans-serif';g.textAlign='center';
 for(const p of places){const T=p.type==='town';g.fillStyle='#14181f';g.beginPath();g.arc(X(p.x),Z(p.z),T?24:9,0,TAU);g.fill();g.fillStyle='#ffd23a';g.beginPath();g.arc(X(p.x),Z(p.z),T?16:5,0,TAU);g.fill()}
 const labels=[...TOWNS.map(t=>t.n),'Summit Observatory','The Meridian Spire','Airport'];
 for(const p of places)if(labels.includes(p.name)){g.lineWidth=14;g.strokeStyle='rgba(12,16,24,.85)';g.strokeText(p.name,X(p.x),Z(p.z)-36);g.fillStyle='#fff';g.fillText(p.name,X(p.x),Z(p.z)-36)}
 const t=targetPoint();if(t){g.strokeStyle='#ffd23a';g.lineWidth=5;g.beginPath();g.arc(X(t.x),Z(t.z),13,0,TAU);g.stroke()}
 g.fillStyle='#ff5a47';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(X(player.x),Z(player.z),9,0,TAU);g.fill();g.stroke()}

/* ---------- audio ---------- */
let AC,engG,engO,engO2,engF,master;
function initAudio(){try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=state.muted?0:.5;master.connect(AC.destination);engG=AC.createGain();engG.gain.value=0;engF=AC.createBiquadFilter();engF.type='lowpass';engF.frequency.value=600;engO=AC.createOscillator();engO.type='sawtooth';engO2=AC.createOscillator();engO2.type='square';engO.connect(engF);engO2.connect(engF);engF.connect(engG);engG.connect(master);engO.start();engO2.start()}catch(e){AC=null}}
function updateAudio(){if(!AC)return;const c=!state.map&&$('help').hidden&&(player.car||player.craft),t=AC.currentTime;if(c){const s=Math.hypot(c.vx,c.vz),gear=(s%14)/14,f=c.type==='volt'?120+s*9:45+gear*55+s*1.3;engO.frequency.setTargetAtTime(f,t,.06);engO2.frequency.setTargetAtTime(f*.501,t,.06);engF.frequency.setTargetAtTime(350+s*18,t,.1);engG.gain.setTargetAtTime(c.type==='volt'?.03+s*.0006:.07+Math.abs(axis()[1])*.04,t,.08)}else engG.gain.setTargetAtTime(0,t,.1)}
function beep(f,dur,type='square',vol=.12,delay=0){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+delay;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur)}
const sfxCoin=()=>{beep(880,.15,'triangle',.2);beep(1320,.3,'triangle',.2,.1)},sfxBump=v=>beep(70,.18,'sine',Math.min(.5,v*.025)),horn=()=>{beep(392,.45,'square',.07);beep(494,.45,'square',.07)};

/* ---------- input ---------- */
function onKey(code){
 if(!state.started)return;
 if(state.map){if(code==='KeyM'||code==='Escape')toggleMap(false);return}
 if(!$('help').hidden){if(code==='Escape'||code==='Slash')$('help').hidden=true;return}
 if(code==='KeyF')enterExit();else if(code==='KeyE'||code==='Enter'){if(code==='Enter'&&state.dialog&&state.dialog.offer)acceptJob();else interact()}
 else if(code==='KeyM')toggleMap(true);else if(code==='KeyV'){cam.mode=(cam.mode+1)%3;cam.d=undefined;toast(['Chase view','Wide view','First person'][cam.mode])}
 else if(code==='KeyT'){state.tod=(state.tod+3)%24;state.lv1=0;lampT=0;toast('Time set to '+clock())}
 else if(code==='KeyH'){if(player.car)horn()}else if(code==='KeyR'){if(player.car)resetCar(player.car);else if(player.craft)homeCraft(player.craft);else reload()}
 else if(code==='KeyN')setMuted(!state.muted);else if(code==='KeyG')toggleGun();else if(/^Digit[0-3]$/.test(code))selW(+code[5])
 else if(code==='Escape'){if(state.dialog)closeDialog();else if(state.scope)state.scope=0;else $('help').hidden=false}
 else if(code==='Slash')$('help').hidden=false}
function setMuted(m){state.muted=m;if(master)master.gain.value=m?0:.5;$('bsound').textContent=m?'Sound off':'Sound on'}
function initInput(){
 document.addEventListener('visibilitychange',()=>{if(AC)document.hidden?AC.suspend():AC.resume()});
 addEventListener('keydown',e=>{if(/^(Arrow|Space)/.test(e.code)&&state.started)e.preventDefault();if(!e.repeat)onKey(e.code);if(!state.map)keys[e.code]=true});
 addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
 // Camera: hold a mouse button (or a finger) on the game and drag to look around.
 const LOOK_X=.0045,LOOK_Y=.003;
 let drag=null;
 const stop=()=>{drag=null};
 canvas.addEventListener('pointerdown',e=>{window.focus();if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id||document.pointerLockElement===canvas)return;
  if(e.pointerType==='mouse'&&!e.buttons){stop();return}
  const dx=clamp(e.clientX-drag.x,-80,80),dy=clamp(e.clientY-drag.y,-60,60);drag.x=e.clientX;drag.y=e.clientY;
  cam.yaw-=dx*LOOK_X;cam.pitch=clamp(cam.pitch+dy*LOOK_Y,cam.mode===2||state.wheel?-1:-.12,.9);cam.idle=0});
 const end=e=>{if(drag&&e.pointerId===drag.id)stop()};
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
 addEventListener('blur',stop);canvas.addEventListener('contextmenu',e=>e.preventDefault());
 // Mouse look: click the game once, then just move the mouse. Esc gives the cursor back.
 const LOCK_X=.0022,LOCK_Y=.0018;
 let lockedAt=0;
 const locked=()=>document.pointerLockElement===canvas;
 const lock=()=>{
  if(!state.started||state.map||state.dialog||state.wheel||locked()||!canvas.requestPointerLock||matchMedia('(pointer:coarse)').matches)return;
  const plain=()=>{const q=canvas.requestPointerLock();q&&q.catch&&q.catch(()=>{})};
  const p=canvas.requestPointerLock({unadjustedMovement:true});
  if(p&&p.catch)p.catch(err=>{if(err.name==='NotSupportedError')plain()})};
 canvas.addEventListener('click',lock);
 document.addEventListener('pointerlockchange',()=>{stop();if(locked()){lockedAt=performance.now();toast('Mouse look on. Press Esc to get your cursor back.')}else CB.fire=0});
 document.addEventListener('mousemove',e=>{
  if(!locked()||performance.now()-lockedAt<120)return;
  const mx=e.movementX,my=e.movementY;
  if(Math.abs(mx)>150||Math.abs(my)>150)return;
  cam.yaw-=mx*LOCK_X;cam.pitch=clamp(cam.pitch+my*LOCK_Y,cam.mode===2||state.wheel?-1:-.12,.9);cam.idle=0});
 canvas.addEventListener('wheel',e=>{cam.zoom=clamp(cam.zoom*(e.deltaY>0?1.1:.9),.5,2.6);e.preventDefault()},{passive:false});
 for(const b of document.querySelectorAll('button'))b.addEventListener('mousedown',e=>e.preventDefault());
 $('bmap').onclick=()=>toggleMap(true);$('mini').onclick=()=>toggleMap(true);$('mapclose').onclick=()=>toggleMap(false);$('btime').onclick=()=>onKey('KeyT');$('bsound').onclick=()=>setMuted(!state.muted);$('bhelp').onclick=()=>$('help').hidden=false;$('helpclose').onclick=()=>$('help').hidden=true;
 $('bfull').onclick=()=>{const d=document;try{(d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen()).catch(()=>toast('Full screen is not available here.'))}catch(e){toast('Full screen is not available here.')}};
 $('daccept').onclick=acceptJob;$('dnext').onclick=()=>{if(state.dialog&&state.dialog.offer)closeDialog();else advanceDialog()};
 $('bigmap').onclick=e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*MW+MX0,z=(e.clientY-r.top)/r.height*MH+MZ0;if(state.job){toast('Finish the current job first.');return}state.waypoint={x,z,y:ground(x,z,0)};drawBigMap()};
 const list=$('places');const seen=new Set();const order=[...TOWNS.map(t=>t.n),'Kettle & Crumb','Arrow Motors','The Meridian Spire','Summit Observatory','Ranger Cabin','Harbor Stadium','Fountain Plaza','Park bandstand','Lighthouse Pier','The Bay Wheel','Sunset Beach','Nova Arcade','Odile Public Library','Bay Museum of Art','Your Loft'];
 const all=places.slice().sort((a,b)=>{const i=order.indexOf(a.name),j=order.indexOf(b.name);return(i<0?99:i)-(j<0?99:j)});
 for(const p of all){if(seen.has(p.name))continue;seen.add(p.name);const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>travel(p);b.addEventListener('mousedown',e=>e.preventDefault());list.appendChild(b)}
 /* touch */
 if(matchMedia('(pointer:coarse)').matches){$('touch').hidden=false;document.body.classList.add('istouch');touch.on=true;const pad=$('pad'),knob=$('knob');let id=null;
  const move=e=>{const r=pad.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l;touch.x=x;touch.y=-y;knob.style.transform=`translate(${x*36}px,${y*36}px)`};
  pad.onpointerdown=e=>{id=e.pointerId;pad.setPointerCapture(id);move(e)};pad.onpointermove=e=>{if(e.pointerId===id)move(e)};pad.onpointerup=pad.onpointercancel=()=>{id=null;touch.x=touch.y=0;knob.style.transform=''};
  $('tf').onclick=()=>onKey('KeyF');$('te').onclick=()=>onKey('KeyE');const br=$('tb');br.onpointerdown=()=>{touch.brake=1;keys.Space=true};br.onpointerup=br.onpointercancel=br.onpointerleave=()=>{touch.brake=0;keys.Space=false}}
}

/* ---------- main ---------- */
let last=0;
function loop(now){const raw=Math.min(.25,(now-last)/1000||0);last=now;const dt=Math.min(.05,raw);
 if(state.started&&!state.map&&$('help').hidden){update(dt);perf.acc+=raw;if(++perf.n>=90){const avg=perf.acc/perf.n;if(avg>.038&&perf.scale>.55)perf.scale-=.1;else if(avg<.019&&perf.scale<1)perf.scale+=.1;perf.acc=perf.n=0}}
 else if(!state.started){state.t+=dt;cam.yaw+=dt*.04;const a=cam.yaw;cam.pos=[Math.sin(a)*430+40,150,Math.cos(a)*430];cam.tgt=[0,45,0]}
 render();if(state.started){updateHUD(dt);updateAudio()}requestAnimationFrame(loop)}


/* ===== first-person car interior ===== */
let G_depth=0;const INTR={};
function carInterior(type){if(INTR[type])return INTR[type];
 const d=CARS[type],cab=d.cab,n=cab.length,zf=cab[n-1][0],zr=cab[0][0],zt=cab[n-2][0],yt=cab[n-2][1],roof=Math.max(...cab.map(a=>a[1])),eyeZ=zf-1.25,belt=interp(d.body,eyeZ,2),hw=interp(d.body,eyeZ,3)*.88,eyeY=Math.min(roof-.2,belt+.3),dx=hw*.42,dz0=zf-.62,dashY=belt-.12;
 const m=new MB(),K=(c,mt=MAT.MATTE)=>m.col(c,mt);
 K(0x1c1d21).rbox(0,dashY,dz0+.2,2*hw-.1,.22,.6,.07,2);K(0x141518).rbox(dx,dashY+.17,dz0+.02,.62,.13,.3,.05,1);K(0x4bd0ff,MAT.GLOW).box(dx,dashY+.1,dz0-.14,.4,.03,.01);K(0x2a2c33).rbox(0,dashY-.34,dz0-.35,.3,.34,1,.06,1);
 for(const s of[-1,1]){K(0x2b2c31).rbox(s*(hw-.04),belt-.3,eyeZ,.08,.55,2,.03,1);K(0x24252a).rbox(s*(hw-.03),belt+.03,eyeZ,.1,.1,2.1,.03,1);
  K(0x23242a).rod([s*(hw-.03),belt,zf+.05],[s*(hw-.12),yt,zt],.045,6);K(0x23242a).rod([s*(hw-.03),belt,zr+.45],[s*(hw-.14),roof-.02,zr+.7],.05,6)}
 K(0x34353b).box(0,roof-.03,(zr+.7+zt)/2,2*hw-.3,.05,zt-zr-.7);K(0x23242a).box(0,yt-.02,zt,2*hw-.3,.07,.1);
 K(0x3a3d46).rbox(-dx,belt-.52,eyeZ-.05,.5,.12,.55,.05,1).rbox(-dx,belt-.12,eyeZ-.36,.5,.7,.13,.05,1).rbox(-dx,belt+.34,eyeZ-.36,.24,.17,.1,.04,1);
 K(0x3a3d46).rbox(dx,belt-.12,eyeZ-.45,.5,.7,.13,.05,1).rbox(0,belt-.3,zr+.55,2*hw-.3,.5,.25,.05,1);
 K(0x0a0e12).rbox(0,yt-.12,zt-.1,.3,.08,.03,.02,1);
 K(0xffffff,MAT.PAINT).box(0,interp(d.body,zf+.6,2)-.03,(zf+.05+d.L/2-.15)/2,interp(d.body,zf+.6,3)*1.7,.07,d.L/2-.2-zf);
 const w=new MB();
 const W=(c,mt=MAT.MATTE)=>w.col(c,mt);W(0x15161a);for(let k=0;k<22;k++){const a=k/22*TAU,b=(k+1)/22*TAU;w.rod([Math.cos(a)*.2,Math.sin(a)*.2,0],[Math.cos(b)*.2,Math.sin(b)*.2,0],.017,6)}
 for(const a of[Math.PI,0,-Math.PI/2])w.rod([0,0,0],[Math.cos(a)*.2,Math.sin(a)*.2,0],.014,6);w.sphere(0,0,0,.05,.05,.03,10,8);
 return INTR[type]={mesh:createMesh(m),wheel:createMesh(w),dx,eyeY,eyeZ,wy:eyeY-.27,wz:eyeZ+.58}}
function drawInterior(c){const I=carInterior(c.type);M4.compose(CARM,c.x,c.y,c.z,c.yaw,c.pitch,c.roll);setModel(CARM,[c.tint[0],c.tint[1],c.tint[2],state.insideRoom?0:1]);drawMesh(I.mesh);
 M4.compose(WL,I.dx,I.wy,I.wz,0,0,-c.steer*4.5);M4.mul(WM,CARM,WL);setModel(WM,[1,1,1,state.insideRoom?0:1]);drawMesh(I.wheel)}


/* ===== airport, planes and boats ===== */
const crafts=[],AIR={},CMESH={};
const CFG={sparrow:{name:'Sparrow SR-1',kind:'plane',vmax:72,stall:26,rot:32,acc:11,tint:[.97,.8,.16]},falcon:{name:'Falcon X jet',kind:'plane',vmax:130,stall:40,rot:46,acc:22,jet:1,tint:[.86,.9,.97]},boat:{name:'Harbor Runner',kind:'boat',vmax:27,tint:[.95,.95,.95]}};
function planeMesh(j){const m=new MB(),K=(c,mt=MAT.PAINT)=>m.col(c,mt),L=j?8.6:6.4,W=j?4.6:5.5,wy=j?.95:1.95;
 K(0xffffff).sphere(0,1.25,0,.82,.88,L/2,16,12);K(0x223344,MAT.METAL).sphere(0,1.78,j?1.4:.6,.6,.5,1.2,12,8);
 K(0xffffff).rbox(0,wy,.2,2*W,.14,j?2:1.7,.06,1);K(0xd9382c,MAT.MATTE).box(0,wy+.09,.2,2*W-.4,.02,.35);
 K(0xffffff).rbox(0,2.1,-L/2+.5,.13,1.6,1.2,.04,1).rbox(0,1.4,-L/2+.4,3.4,.1,.9,.04,1);
 K(0x15161a,MAT.RUBBER);for(const x of[-1,1]){m.sphere(x*1,.33,.5,.12,.33,.33,8,6);m.rod([x*1,.4,.5],[x*.7,1.0,.5],.04,5)}m.sphere(0,.3,L/2-1.3,.1,.3,.3,8,6);m.rod([0,.4,L/2-1.3],[0,1.0,L/2-1.3],.04,5);
 if(j){K(0x6b7380,MAT.METAL);for(const x of[-1,1])m.sphere(x*1.5,.85,-.3,.45,.45,1.7,10,8)}else K(0xd9382c,MAT.MATTE).sphere(0,1.25,L/2+.02,.3,.3,.3,10,8);
 let prop=null;if(!j){const w=new MB();w.col(0x1b1c20,MAT.MATTE);w.rod([0,-1.1,0],[0,1.1,0],.06,5);w.rod([-1.1,0,0],[1.1,0,0],.06,5);prop=createMesh(w)}
 return{mesh:createMesh(m),prop,py:1.25,pz:L/2+.12,fp:[0,1.8,L/2-1]}}
function boatMesh(){const m=new MB(),K=(c,mt=MAT.PAINT)=>m.col(c,mt);
 K(0xffffff).rbox(0,.1,-.3,2.5,.95,5.6,.35,2).sphere(0,.12,2.5,1.25,.48,1.7,14,8);K(0x7b5a3a,MAT.WOOD).box(0,.62,-.2,2.1,.05,5.4);
 K(0xffffff).rbox(0,1.25,.3,1.8,1,2.3,.2,2);K(0x223344,MAT.METAL).box(0,1.45,1.46,1.6,.5,.05);K(0x23242a,MAT.MATTE).rbox(0,.75,-2.9,.5,1,.5,.1,1).rbox(0,.95,-1.6,1.4,.3,.5,.08,1);
 return{mesh:createMesh(m),fp:[0,1.8,.9]}}
function addCraft(type,x,z,yaw,tint){const c=CFG[type];if(!CMESH[type])CMESH[type]=c.kind==='plane'?planeMesh(c.jet):boatMesh();const M=CMESH[type];
 const k={kind:c.kind,type,cfg:c,d:{name:c.name},x,z,yaw,y:c.kind==='plane'?.12:-1.3,pitch:0,roll:0,vx:0,vz:0,vy:0,spd:0,thr:0,spin:0,tint:tint||c.tint,mesh:M.mesh,prop:M.prop,py:M.py,pz:M.pz,fp:M.fp,home:{x,z,yaw}};crafts.push(k);return k}
function initCrafts(){
 const m=new MB(),K=(c,mt=MAT.MATTE)=>m.col(c,mt),B=(x0,z0,x1,z1,mc,h)=>{addBox(x0,z0,x1,z1,-5,h);mapShapes.push({x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,c:mc})};
 K(0x6f8f4a,MAT.GRASS).flat(AP.x0,AP.z0,AP.x1,AP.z1,.08);K(0x2c2e33,MAT.ASPHALT).flat(1100,285,1800,315,.12);K(0x3a3d43,MAT.ASPHALT).flat(1170,252,1630,285,.12);
 K(0xf2f2f2);for(let x=1135;x<1780;x+=40)m.box(x,.13,300,18,.02,.9);for(let i=-3;i<=3;i++){m.box(1112,.13,300+i*3.6,14,.02,1.3);m.box(1788,.13,300+i*3.6,14,.02,1.3)}m.box(1450,.13,286.3,700,.02,.5).box(1450,.13,313.7,700,.02,.5);
 K(0xe0b422);m.box(1400,.13,268.5,440,.02,.35);
 K(0xdfe3e8,MAT.MASONRY).rbox(1480,6.1,230,150,12,36,.8,2);K(0x2a4560).box(1480,5,248.1,140,5,.4);K(0x8a929c).rbox(1480,12.3,232,156,.6,42,.2,1);
 K(0xdfe3e8,MAT.MASONRY).rbox(1600,14,235,9,28,9,.5,1);K(0x2a4560).rbox(1600,30.5,235,15,5,15,.6,1);K(0x8a929c).rbox(1600,33.4,235,17,.8,17,.2,1);
 for(const x of[1205,1265]){K(0xb9c0c8,MAT.METAL).rbox(x,7.1,232,50,14,40,.8,2);K(0x3b4048).box(x,4,252.15,34,8,.3)}
 B(1405,212,1555,248,'#cfd4da',13);B(1595.5,230.5,1604.5,239.5,'#cfd4da',34);B(1180,212,1230,252,'#aab2ba',15);B(1240,212,1290,252,'#aab2ba',15);
 mapShapes.push({x:1450,z:300,w:700,d:30,c:'#4b4f57'},{x:1400,z:268,w:460,d:33,c:'#686c74'});
 AIR.mesh=createMesh(m);
 places.push({name:'Airport',type:'airport',x:1450,z:300,y:.12});addCraft('sparrow',1380,270,Math.PI/2);addCraft('falcon',1470,270,Math.PI/2);addCraft('sparrow',1560,270,Math.PI/2,[.2,.5,.85]);
 addCraft('boat',162,960,0);addCraft('boat',140,992,0,[.85,.2,.2]);addCraft('boat',162,1004,0,[.2,.5,.85]);
 if($('tbtns')){const b=document.createElement('button');b.textContent='Dive';b.onpointerdown=()=>{keys.ShiftLeft=true};b.onpointerup=b.onpointercancel=b.onpointerleave=()=>{keys.ShiftLeft=false};$('tbtns').appendChild(b)}}
function drawCrafts(){
 if(AIR.mesh&&Math.hypot(player.x-1450,player.z-300)<2200){M4.compose(TRM,0,0,0,0,0,0,1,1,1);setModel(TRM,[1,1,1,1]);drawMesh(AIR.mesh)}
 for(const k of crafts){if(Math.hypot(k.x-player.x,k.z-player.z)>(k.kind==='plane'?2500:900))continue;if(k===player.craft&&cam.mode===2){if(k.kind==='plane')drawCockpit(k);continue}
 
  M4.compose(CARM,k.x,k.y,k.z,k.yaw,k.pitch,k.roll,1,1,1);setModel(CARM,[k.tint[0],k.tint[1],k.tint[2],1]);drawMesh(k.mesh);
  if(k.prop){M4.compose(WL,0,k.py,k.pz,0,0,k.spin%TAU,1,1,1);M4.mul(WM,CARM,WL);setModel(WM,[1,1,1,1]);drawMesh(k.prop)}}}
function nearestCraft(){let best=null,bd=1e9;for(const k of crafts){if(Math.abs(k.y-player.y)>3)continue;const d=Math.hypot(k.x-player.x,k.z-player.z)-(k.kind==='plane'?3.5:1.5);if(d<bd){bd=d;best=k}}return bd<3.2?best:null}
function boardCraft(k){k.pyaw=undefined;if(CB.gun)selW(0);player.craft=k;cam.idle=9;cam.d=undefined;cam.yaw=k.yaw;cam.pitch=.22;
 toast(k.kind==='plane'?k.d.name+': W/S throttle, A/D bank, Space nose up, Shift nose down, V cockpit view, F exit, R reset':k.d.name+': W/S throttle, A/D steer, F to get out beside a pier or shore, R to reset')}
function exitCraft(){const k=player.craft;let spot=null;
 if(k.kind==='plane'){if(k.spd>6||k.y>ground(k.x,k.z,k.y+2)+.6){toast('Land and stop before getting out.');return}spot=[k.x+Math.cos(k.yaw)*3.4,k.z-Math.sin(k.yaw)*3.4,ground(k.x,k.z,k.y+2)]}
 else for(const r of[3.5,5,7,9])for(let a=0;a<16&&!spot;a++){const x=k.x+Math.sin(a*.39)*r,z=k.z+Math.cos(a*.39)*r,g=ground(x,z,3);if(g>-.6&&!collide(x,z,.4,g).hit)spot=[x,z,g]}
 if(!spot){toast('Pull up next to a pier or the shore to get out.');return}
 player.craft=null;k.spd=k.thr=0;k.vx=k.vz=0;player.x=spot[0];player.z=spot[1];player.y=spot[2];player.vy=0;cam.d=undefined}
function homeCraft(k){k.x=k.home.x;k.z=k.home.z;k.yaw=k.home.yaw;k.y=ground(k.x,k.z,3);k.pitch=k.roll=k.spd=k.thr=k.vx=k.vz=k.vy=0;cam.yaw=k.yaw;toast(k.kind==='plane'?'Back on the apron.':'Back at the pier.')}
function crashCraft(k,why){beep(55,.5,'sawtooth',.3);beep(90,.3,'square',.2);const was=k===player.craft;player.craft=null;homeCraft(k);toast(why);
 fade(()=>{if(was){const p=k.kind==='plane'?[1480,255]:[150,950];player.x=p[0];player.z=p[1];player.y=ground(p[0],p[1],3);player.vy=0;cam.d=undefined}})}
function idleCraft(k,dt){if(k.kind==='boat'){k.y=-1.3+Math.sin(state.t*1.7+k.x)*.05;k.roll=Math.sin(state.t*1.1+k.z)*.02;k.pitch=Math.sin(state.t*1.3+k.x)*.015;k.x+=k.vx*dt;k.z+=k.vz*dt;k.vx*=Math.exp(-dt);k.vz*=Math.exp(-dt)}}
function updateCraft(k,dt,ix,iy){
 const up=keys.Space||touch.brake,down=keys.ShiftLeft||keys.ShiftRight,c=k.cfg;
 if(!(cam.mode===2&&k.kind==='plane')&&cam.idle>1.2&&Math.abs(k.spd)>2){cam.yaw+=angDiff(cam.yaw,k.yaw)*Math.min(1,dt*2.5);cam.pitch+=((k.kind==='plane'?.16:.22)-cam.pitch)*Math.min(1,dt*1.2)}
 if(k.kind==='boat'){
  const tg=iy>0?c.vmax*iy:iy<0?-6:0;k.spd+=(tg-k.spd)*Math.min(1,dt*(iy?.9:.5));
  k.yaw-=ix*dt*1.05*Math.min(1,.25+Math.abs(k.spd)/8)*(k.spd<0?-1:1);
  const hx=Math.sin(k.yaw),hz=Math.cos(k.yaw);k.vx+=(hx*k.spd-k.vx)*Math.min(1,dt*1.6);k.vz+=(hz*k.spd-k.vz)*Math.min(1,dt*1.6);
  const nx=k.x+k.vx*dt,nz=k.z+k.vz*dt;let ok=ground(nx,nz,2)<-1.4;if(ok&&collide(nx,nz,1.5,0).hit)ok=false;
  if(ok){k.x=nx;k.z=nz}else{const sp=Math.hypot(k.vx,k.vz);if(sp>6)sfxBump(sp);k.spd*=-.25;k.vx*=-.25;k.vz*=-.25}
  k.y=-1.3+Math.sin(state.t*1.7)*.05;k.pitch=-Math.min(.14,Math.abs(k.spd)*.006)+Math.sin(state.t*1.3)*.015;k.roll=Math.sin(state.t*1.1)*.02+ix*Math.min(.2,Math.abs(k.spd)*.01);
  k.spin+=k.spd*dt;return}
 k.thr=clamp(k.thr+(iy>0?1:iy<0?-1:0)*dt*.45,0,1);
 const g0=baseH(k.x,k.z),air=k.y>g0+.4,tg=k.thr*c.vmax,a=c.acc*(tg>k.spd?1:1.4);k.spd+=clamp(tg-k.spd,-a*dt,a*dt);
 if(!air&&iy<0&&k.thr<.05)k.spd=Math.max(0,k.spd-18*dt);
 const hard=k.vy<-24||Math.abs(k.roll)>.5||(k.pitch>.35&&k.spd>c.stall);
 if(!air&&k.y>g0+.001&&hard){crashCraft(k,'Crash! The plane was towed back to the airport.');return}
 const lift=clamp((k.spd-c.stall*.7)/(c.stall*.6),0,1);let tp=0;
 if(up&&(air||k.spd>c.rot))tp=-.5*(k.spd>c.stall*.8?1:.4);if(down)tp=air?.45:0;if(air)tp+=(1-lift)*.55;
 k.pitch+=(tp-k.pitch)*Math.min(1,dt*1.8);
 const climb=-Math.sin(k.pitch)*k.spd;
 if(air){k.vy=climb-(1-lift)*12;k.y+=k.vy*dt}else if(climb>1.5&&k.spd>c.rot){k.y+=climb*dt+.05;k.vy=climb}else{k.vy=0;k.y=g0;if(k.pitch<0&&!up)k.pitch*=.9}
 if(air){k.roll+=(ix*.65-k.roll)*Math.min(1,dt*3);k.yaw-=Math.sin(k.roll)*dt*1.1*clamp(k.spd/45,.3,1.4)}else{k.roll*=Math.max(0,1-dt*6);k.yaw-=ix*dt*.8*Math.min(1,k.spd/12)}
 const cp=Math.cos(k.pitch);k.vx=Math.sin(k.yaw)*cp*k.spd;k.vz=Math.cos(k.yaw)*cp*k.spd;
 const nx=k.x+k.vx*dt,nz=k.z+k.vz*dt;
 if(!air&&baseH(nx,nz)-k.y>1.2){k.spd=0;k.vx=k.vz=0}else{k.x=nx;k.z=nz}
 k.spin+=(k.thr*70+k.spd*.5)*dt;k.y=Math.min(k.y,1800);
 const g=baseH(k.x,k.z);
 if(k.y<g){if(g-k.y>1.6||hard){crashCraft(k,'Crash! The plane was towed back to the airport.');return}k.y=g;k.vy=0}
 else if(baseH(k.x,k.z)<-1.2&&k.y<-.8){crashCraft(k,'Splashdown! The plane was recovered.');return}
 if(!(k.x+k.y+k.z===k.x+k.y+k.z)){homeCraft(k);return}
 if(collideTall(k.x,k.z,k.y+1.2)||collideTall(k.x,k.z,k.y+2.6)){crashCraft(k,'You hit a building. The plane was towed back.');return}}

function cockEye(k,C){return[k.x+Math.cos(k.yaw)*C.e[0]+Math.sin(k.yaw)*C.e[2],k.y+C.e[1],k.z-Math.sin(k.yaw)*C.e[0]+Math.cos(k.yaw)*C.e[2]]}
function cockpit(type){const key='c_'+type;if(CMESH[key])return CMESH[key];
 const c=CFG[type],j=c.jet,L=j?8.6:6.4,W=j?4.6:5.5,wy=j?.95:1.95,ex=.32,ey=1.62,ez=j?1:.25,zp=ez+.95,o=(x,y,z)=>[x-ex,y-ey,z-ez],m=new MB(),K=(col,mt=MAT.MATTE)=>m.col(col,mt);
 K(0x1b1c20).rbox(...o(0,1.28,zp),1.7,.5,.34,.06,1);K(0x15161a).rbox(...o(0,1.57,zp+.05),1.7,.07,.55,.03,1);
 const gc=[0x4bd0ff,0x6dff8a,0xffc247,0x4bd0ff,0xff6a5a,0x6dff8a];for(let i=0;i<6;i++)K(gc[i],MAT.GLOW).box(...o(-.6+i*.24,1.27+(i%2)*.1,zp-.18),.13,.13,.02);K(0x2e7dbb,MAT.GLOW).box(...o(ex,1.36,zp-.18),.24,.24,.02);
 K(0x3a3d46);for(const x of[ex,-.32]){m.rbox(...o(x,1,ez-.4),.5,.8,.14,.05,1);m.rbox(...o(x,.72,ez-.05),.5,.12,.5,.05,1)}
 for(const s of[-1,1]){K(0x2b2c31).rbox(...o(s*.8,1.15,ez),.06,.8,2.2,.02,1);K(0x23242a);m.rod(o(s*.74,1.52,zp+.1),o(s*.62,2.2,ez-.35),.04,6)}
 K(0x34353b).box(...o(0,2.24,ez-.25),1.4,.05,2).box(...o(0,2.2,ez+.5),1.4,.06,.08);K(0x23242a);m.rod(o(0,1.56,zp+.12),o(0,2.2,ez+.5),.03,6);
 K(0xffffff,MAT.PAINT);const cd=L/2+.1-zp;m.rbox(...o(0,1.3,zp+cd/2),1.45,.5,cd,.3,1);
 for(const s of[-1,1])m.rbox(...o(s*(W/2+.45),wy,.2),W-.9,.14,j?2:1.7,.06,1);
 if(!j)K(0xd9382c).sphere(...o(0,1.25,L/2+.02),.3,.3,.3,10,8);
 const w=new MB();w.col(0x15161a,MAT.MATTE);for(let k=0;k<18;k++){const a=k/18*TAU,b=(k+1)/18*TAU;w.rod([Math.cos(a)*.15,Math.sin(a)*.15,0],[Math.cos(b)*.15,Math.sin(b)*.15,0],.015,6)}w.rod([0,0,0],[0,-.05,.4],.03,6);
 return CMESH[key]={mesh:createMesh(m),yoke:createMesh(w),e:[ex,ey,ez],yy:1.27-ey,yz:.55}}
function drawCockpit(k){const C=cockpit(k.type),P=cockEye(k,C);M4.compose(CARM,P[0],P[1],P[2],k.yaw,k.pitch,k.roll,1,1,1);setModel(CARM,[k.tint[0],k.tint[1],k.tint[2],1]);drawMesh(C.mesh);
 M4.compose(WL,0,C.yy,C.yz,0,0,k.roll*1.3,1,1,1);M4.mul(WM,CARM,WL);setModel(WM,[1,1,1,1]);drawMesh(C.yoke);
 if(k.prop){M4.compose(WL,-C.e[0],k.py-C.e[1],k.pz-C.e[2],0,0,k.spin%TAU,1,1,1);M4.mul(WM,CARM,WL);setModel(WM,[1,1,1,1]);drawMesh(k.prop)}}
function craftCam(dt){const k=player.craft,fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);cam.fov+=((cam.mode===2&&k.kind==='plane'?1.25:1.08)-cam.fov)*Math.min(1,dt*6);
 if(cam.mode===2&&k.kind==='plane'){const C=cockpit(k.type),P=cockEye(k,C);if(k.pyaw!==undefined)cam.yaw+=angDiff(k.pyaw,k.yaw);k.pyaw=k.yaw;if(cam.idle>.8){cam.yaw+=angDiff(cam.yaw,k.yaw)*Math.min(1,dt*4);cam.pitch*=Math.max(0,1-dt*4)}
  const pv=k.pitch+cam.pitch,cv=Math.cos(pv);cam.pos=P;cam.tgt=[P[0]+Math.sin(cam.yaw)*cv,P[1]-Math.sin(pv),P[2]+Math.cos(cam.yaw)*cv];cam.up=[Math.sin(k.roll)*Math.cos(cam.yaw),Math.cos(k.roll),-Math.sin(k.roll)*Math.sin(cam.yaw)];return}
 k.pyaw=undefined;
 if(cam.mode===2){const f=k.fp,a=Math.sin(k.yaw),b=Math.cos(k.yaw);cam.pos=[k.x+a*f[2],k.y+f[1],k.z+b*f[2]];cam.tgt=[cam.pos[0]+fx*cp,cam.pos[1]-sp,cam.pos[2]+fz*cp];return}
 const pl=k.kind==='plane',dist=(pl?24:11)*(cam.mode===1?1.5:1)*cam.zoom,ty=k.y+(pl?2.2:1.8),x=k.x-fx*cp*dist,z=k.z-fz*cp*dist;
 const y=Math.max(ty+sp*dist,baseH(x,z)+1.2,pl?-1e9:-.2);cam.pos=[x,y,z];cam.tgt=[k.x,ty,k.z]}

/* ===== combat, guns and police ===== */
const TRM=M4.new();
const WP=[{n:'Pistol',dmg:25,cd:.28,sp:.012,pel:1,auto:0,rec:.03,range:90,mag:12,snd:[150,.1]},{n:'SMG',dmg:12,cd:.085,sp:.03,pel:1,auto:1,rec:.012,range:70,mag:30,snd:[190,.06]},{n:'Shotgun',dmg:11,cd:.85,sp:.075,pel:8,auto:0,rec:.09,range:32,mag:6,snd:[90,.2]}];
const CB={w:0,ws:[{mag:12,res:48},{mag:30,res:90},{mag:6,res:24}],bloom:0,held:0,tr:[],gun:0,cd:0,reload:0,heat:0,hp:100,hurt:0,hit:0,regen:0,quiet:0,spawnT:0,fire:0,ht:0};
const copLook={skin:0xf1c7a0,hair:0x4a2f1d,style:'short',shirt:0x27446e,pants:0x1c2a45,shoes:0x15161a,h:1.05,w:1.08,hat:'police',badge:1,longSleeve:1,gun:1};
function combatInit(){
 const d=document.createElement('div');d.style.cssText='position:absolute;left:50%;top:10px;transform:translateX(-50%);padding:6px 12px;font:600 13px system-ui;color:#fff;background:rgba(15,20,30,.72);border-radius:10px;min-width:160px;text-align:center;pointer-events:none';
 d.innerHTML='<div id="cbstars" style="font-size:16px;letter-spacing:3px;color:#ffd23a;height:20px"></div><div style="height:7px;background:#3a3f4b;border-radius:4px;margin:3px 0"><div id="cbhp" style="height:100%;width:100%;background:#5ccb6a;border-radius:4px"></div></div><div id="cbammo"></div>';
 $('hud').appendChild(d);{const m=new MB();m.col(0xffe9a0,MAT.GLOW).box(0,0,.5,.035,.035,1);CB.trm=createMesh(m)}
 const h=document.createElement('div');h.id='cbhurt';h.style.cssText='position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 120px 30px #d11;opacity:0;transition:opacity .25s;z-index:5';document.body.appendChild(h);
 const x=document.createElement('div');x.id='cbx';x.style.cssText='position:fixed;left:50%;top:50%;width:18px;height:18px;margin:-9px;border:2px solid #fff;border-radius:50%;pointer-events:none;opacity:0;z-index:4';document.body.appendChild(x);
 canvas.addEventListener('mousedown',e=>{if(e.button===2&&CB.gun||e.button===0&&document.pointerLockElement===canvas)CB.fire=1});addEventListener('mouseup',()=>CB.fire=0);
 if($('tbtns')){const b=document.createElement('button');b.textContent='Hit';b.onpointerdown=()=>{keys.KeyX=true};b.onpointerup=b.onpointercancel=b.onpointerleave=()=>{keys.KeyX=false};$('tbtns').appendChild(b);for(const[n,code]of[['Reset / R','KeyR'],['View','KeyV']]){const v=document.createElement('button');v.textContent=n;v.onclick=()=>onKey(code);$('tbtns').appendChild(v)}const g=document.createElement('button');g.textContent='Gun';g.onclick=toggleGun;$('tbtns').appendChild(g)}
}
function selW(n){if(player.car||player.craft||state.dialog)return;CB.reload=0;if(n===0)CB.gun=0;else{CB.gun=1;CB.w=n-1}player.look.gun=CB.gun;toast(CB.gun?WP[CB.w].n+' ready. X or click to fire, R to reload.':'Fists up. Press X to punch.')}
function toggleGun(){selW(!CB.gun?1:CB.w<2?CB.w+2:0)}
function reload(){const w=WP[CB.w],a=CB.ws[CB.w];if(!CB.gun||CB.reload>0||a.mag>=w.mag||a.res<=0)return;CB.reload=1.4}
function finishReload(){const w=WP[CB.w],a=CB.ws[CB.w],n=Math.min(w.mag-a.mag,a.res);a.mag+=n;a.res-=n}
function drawTracers(){if(!CB.trm)return;for(const t of CB.tr){const a=t.a,b=t.b,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz)||1;M4.compose(TRM,a[0],a[1],a[2],Math.atan2(dx,dz),-Math.atan2(dy,Math.hypot(dx,dz)),0,1,1,L);setModel(TRM,[1,1,1,1]);drawMesh(CB.trm)}}
function losClear(x0,z0,x1,z1,y){const d=Math.hypot(x1-x0,z1-z0);for(let t=2;t<d-1;t+=2)if(collideTall(x0+(x1-x0)*t/d,z0+(z1-z0)*t/d,y))return false;return true}
function crime(min,add){CB.heat=Math.min(5,Math.max(CB.heat,min)+add);CB.quiet=0}
function hurt(p,a,dx,dz,k=6){
 if(p.dead>0)return;if(p.hp===undefined)p.hp=p.cop?60:40;p.hp-=a;CB.hit=.2;beep(900,.05,'square',.08);
 p.kx=dx*k;p.kz=dz*k;if(!p.cop){p.scared=.9;if(p.talking)closeDialog();if(p.ped)p.dir*=-1}
 const dead=p.hp<=0;if(dead){p.dead=p.cop?12:25;p.hp=undefined;if(p.cop){CB.ws[0].res+=12;CB.ws[1].res+=15;CB.ws[2].res+=3;toast('Picked up ammo from the officer.')}}
 if(p.cop)crime(2.1,dead?1.2:.3);else crime(dead?1.1:.5,dead?.7:.3)}
function hurtPlayer(a){if(player.craft&&player.y>6)return;if(player.car)a*=.6;CB.hp-=a;CB.hurt=.35;CB.regen=0;if(CB.hp<=0)die()}
function die(){closeDialog();state.wheel=null;state.scope=0;CB.hp=100;CB.heat=0;CB.quiet=0;CB.gun=0;player.look.gun=0;state.money=Math.floor(state.money*.8);toast('Wasted. You woke up at the loft, 20% poorer, and the police lost interest.');
 fade(()=>{if(player.craft){player.craft.occ=0;player.craft=null}if(player.car){const c=player.car;player.car=null;c.mode='parked'}player.x=-66;player.z=91.4;player.y=.12;player.vy=0;cam.d=undefined;for(const p of people)if(p.cop)p.rm=1})}
function rayTrace(o,v,range){const hd=Math.hypot(v[0],v[2])||1e-6;let end=range;
 for(let t=1;t<range;t+=.6){const x=o[0]+v[0]*t,y=o[1]+v[1]*t,z=o[2]+v[2]*t;if(collideTall(x,z,y)||ground(x,z,y+.5)>y+.05){end=t;break}}
 let best=null,bs=end*hd,head=0;const near=Math.max(.4,((player.x-o[0])*v[0]+(player.z-o[2])*v[2])/hd+.4);
 for(const p of people){if(p.dead>0||Math.abs(p.y-o[1])>40)continue;const px=p.x-o[0],pz=p.z-o[2],s=(px*v[0]+pz*v[2])/hd;if(s<near||s>bs||Math.abs(px*v[2]-pz*v[0])/hd>.42)continue;const y=o[1]+v[1]/hd*s;if(y<p.y-.05||y>p.y+1.95)continue;bs=s;best=p;head=y>p.y+1.55}
 return{p:best,head,end:[o[0]+v[0]*bs/hd,o[1]+v[1]*bs/hd,o[2]+v[2]*bs/hd]}}
function attack(){
 if(CB.cd>0||CB.reload>0)return;const yaw=cam.yaw;
 if(CB.gun){
  const w=WP[CB.w],a=CB.ws[CB.w];if(a.mag<=0){reload();return}
  a.mag--;CB.cd=w.cd;player.yaw=yaw;beep(w.snd[0],w.snd[1],'sawtooth',.22);beep(70,.14,'square',.16);
  CB.bloom=Math.min(1,CB.bloom+w.rec*9);cam.pitch-=w.rec*(.7+Math.random()*.6);cam.yaw+=(Math.random()-.5)*w.rec;cam.idle=0;
  const o=cam.pos,f=[cam.tgt[0]-o[0],cam.tgt[1]-o[1],cam.tgt[2]-o[2]],fl=Math.hypot(f[0],f[1],f[2]),by=Math.atan2(f[0],f[2]),bp=Math.asin(f[1]/fl),spr=w.sp+CB.bloom*.03+player.moving*.015,mz=[player.x+Math.sin(yaw)*.7,player.y+1.3,player.z+Math.cos(yaw)*.7];
  for(let i=0;i<w.pel;i++){const ay=by+(Math.random()+Math.random()-1)*spr,ap=bp+(Math.random()+Math.random()-1)*spr,cp=Math.cos(ap),r=rayTrace(o,[cp*Math.sin(ay),Math.sin(ap),cp*Math.cos(ay)],w.range);
   CB.tr.push({a:mz,b:r.end,t:.07});
   if(r.p)hurt(r.p,w.dmg*(r.head?2.5:1)*clamp(1.15-Math.hypot(r.end[0]-o[0],r.end[2]-o[2])/w.range,.25,1),Math.sin(ay),Math.cos(ay))}
  if(a.mag<=0)reload();
 }else{
  CB.cd=.45;beep(200,.05,'triangle',.12);let best=null,bd=1e9;
  for(const p of people){if(p.dead>0)continue;const dx=p.x-player.x,dz=p.z-player.z,d=Math.hypot(dx,dz);if(d<2.3&&Math.abs(p.y-player.y)<2&&Math.abs(angDiff(yaw,Math.atan2(dx,dz)))<1&&d<bd){bd=d;best=p}}
  if(best)hurt(best,12,Math.sin(yaw),Math.cos(yaw))}}
function carHits(car){
 if(car&&car.kind)return;
 if(car){const sp=Math.hypot(car.vx,car.vz);if(sp<2.5)return;
  for(const p of people){const dx=p.x-car.x,dz=p.z-car.z;if(dx*dx+dz*dz>30||p.dead>0||p.hitT>state.t||Math.abs(p.y-car.y)>2)continue;
   for(const[ax,az]of carCircles(car))if(Math.hypot(dx-ax,dz-az)<1.25){p.hitT=state.t+.5;hurt(p,Math.min(120,sp*3.4),car.vx/sp,car.vz/sp,Math.min(16,sp*.8));car.vx*=.95;car.vz*=.95;sfxBump(sp*.6);break}}
 }else for(const c of cars){if(c.mode!=='traffic')continue;const sp=Math.hypot(c.vx,c.vz);if(sp<4||c.hitP>state.t)continue;const dx=player.x-c.x,dz=player.z-c.z;if(dx*dx+dz*dz>30||Math.abs(c.y-player.y)>2)continue;
  for(const[ax,az]of carCircles(c))if(Math.hypot(dx-ax,dz-az)<1.3){c.hitP=state.t+.8;hurtPlayer(sp*2.6);player.vy=3;sfxBump(sp);break}}}
function spawnCop(p){
 for(let n=0;n<14;n++){const a=Math.random()*TAU,r=(player.car?70:30)+Math.random()*40,x=player.x+Math.sin(a)*r,z=player.z+Math.cos(a)*r,y=ground(x,z,player.y+3);
  if(y<-.5||Math.abs(y-player.y)>4||collide(x,z,.5,y).hit||roomAt(x,y,z))continue;
  if(p){p.x=x;p.y=y;p.z=z}else people.push({cop:1,look:copLook,seed:people.length+7,phase:Math.random()*9,moving:0,x,y,z,yaw:0,name:'Officer',role:'Police',lines:[],named:0,hp:60});return}}
function updateCop(p,dt,wanted){
 if(p.dead>0){p.dead-=dt;p.moving=0;if(p.dead<=0)p.rm=1;return}
 const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz)||1;
 if(p.kx||p.kz){const r=collide(p.x+p.kx*dt,p.z+p.kz*dt,.3,p.y);p.x=r.x;p.z=r.z;p.kx*=Math.exp(-5*dt);p.kz*=Math.exp(-5*dt);if(Math.abs(p.kx)+Math.abs(p.kz)<.2)p.kx=p.kz=0}
 if(wanted>0&&d>140){spawnCop(p);return}
 const away=wanted<=0,sp=away?3.4:player.car?9.5:wanted>=3?7:5.2,stop=wanted>=2?12:1.4;
 if(away||d>stop){const m=away?-1:1,r=collide(p.x+dx/d*sp*m*dt,p.z+dz/d*sp*m*dt,.32,p.y);p.x=r.x;p.z=r.z;p.moving=sp>6?1.3:1;p.phase+=dt*sp*2.2}else p.moving=0;
 p.yaw+=angDiff(p.yaw,Math.atan2(dx*(away?-1:1),dz*(away?-1:1)))*Math.min(1,dt*10);
 p.y=ground(p.x,p.z,p.y+.6);
 if(away)return;
 p.cdn=(p.cdn??Math.random()*1.2)-dt;
 if(p.cdn<=0){
  if(wanted>=2&&d<38&&d>3&&Math.abs(player.y-p.y)<25&&losClear(p.x,p.z,player.x,player.z,p.y+1.2)){p.cdn=1+Math.random()*.9;beep(180,.07,'sawtooth',Math.max(.02,.12-d*.003));CB.tr.push({a:[p.x+Math.sin(p.yaw)*.5,p.y+1.35,p.z+Math.cos(p.yaw)*.5],b:[player.x,player.y+1.2,player.z],t:.08});if(Math.random()<.45)hurtPlayer(wanted>=4?9:6)}
  else if(d<1.9&&Math.abs(player.y-p.y)<2){p.cdn=1;hurtPlayer(5)}}}
function combatUpdate(dt){
 const car=player.car||player.craft;carHits(car);CB.cd=Math.max(0,CB.cd-dt);if(CB.reload>0&&(CB.reload-=dt)<=0)finishReload();CB.bloom=Math.max(0,CB.bloom-dt*1.8);for(const t of CB.tr)t.t-=dt;CB.tr=CB.tr.filter(t=>t.t>0);
 if(CB.gun&&!car&&cam.idle>1.2)cam.pitch+=(.04-cam.pitch)*Math.min(1,dt*1.5);
 if(car&&CB.gun){CB.gun=0;player.look.gun=0}
 if(!car&&CB.gun&&cam.mode!==2&&!state.dialog)player.yaw+=angDiff(player.yaw,cam.yaw)*Math.min(1,dt*10);
 if(!car&&!state.dialog&&!state.map&&!state.wheel&&(keys.KeyX||CB.fire)&&(!CB.held||!CB.gun||WP[CB.w].auto))attack();CB.held=!!(keys.KeyX||CB.fire);
 CB.hurt=Math.max(0,CB.hurt-dt);CB.hit=Math.max(0,CB.hit-dt);CB.regen+=dt;if(CB.regen>6&&CB.hp<100)CB.hp=Math.min(100,CB.hp+dt*4);
 const w=Math.min(5,Math.ceil(CB.heat-1e-6));let near=0,alive=0;
 for(let i=people.length-1;i>=0;i--){const p=people[i];if(!p.cop)continue;updateCop(p,dt,w);
  const d=Math.hypot(p.x-player.x,p.z-player.z);if(p.rm||(w<=0&&d>70&&!(p.dead>0))){people.splice(i,1);continue}if(!(p.dead>0)){alive++;if(d<45&&Math.abs(player.y-p.y)<25&&losClear(p.x,p.z,player.x,player.z,p.y+1.2))near=1}}
 if(w>0&&alive<Math.min(8,1+w*2)&&(CB.spawnT-=dt)<=0){spawnCop();CB.spawnT=1.6}
 if(near)CB.quiet=0;else CB.quiet+=dt;if(CB.heat>0&&CB.quiet>6)CB.heat=Math.max(0,CB.heat-dt*.14);
 if((CB.ht-=dt)>0)return;CB.ht=.1;
 $('cbstars').textContent='★'.repeat(w)+'☆'.repeat(5-w);$('cbhp').style.width=Math.max(0,CB.hp)+'%';$('cbhp').style.background=CB.hp>55?'#5ccb6a':CB.hp>25?'#e6b83a':'#e04a3a';
 $('cbammo').textContent=CB.gun?(CB.reload>0?'Reloading…':WP[CB.w].n+' '+CB.ws[CB.w].mag+' / '+CB.ws[CB.w].res):'Fists · G for guns';
 $('cbhurt').style.opacity=CB.hurt>0?1:0;const x=$('cbx');x.style.opacity=CB.gun&&!car?.9:0;x.style.borderColor=CB.hit>0?'#ff4040':'#fff';x.style.transform='scale('+(1+CB.bloom*2.5+player.moving*.4)+')'}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('toast').textContent='Graphics reset. Reloading when the browser recovers…';$('toast').classList.add('on')});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
async function main(){
 try{
  if(!gl)throw new Error('This browser does not support WebGL 2.');
  prog=program(VS,FS);sprog=program(SKY_VS,SKY_FS);dprog=program(VS,DEPTH_FS);emptyVAO=gl.createVertexArray();
  await buildWorld();
  const mk=()=>{for(const t of[sh0,sh1])if(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f)}Q=QUALITY[$('quality').value];sh0=shadowTarget(Q.shadow);sh1=shadowTarget(Q.shadow);state.lv1=0};mk();
  $('quality').onchange=mk;
  initInput();combatInit();
  const saved=window.claude?.hot?.data;if(saved&&saved.p){Object.assign(player,{x:saved.p[0],y:saved.p[1],z:saved.p[2]});state.money=saved.money||0;state.tod=saved.tod??state.tod}
  window.claude?.hot?.snapshot?.(()=>({p:[player.x,player.y,player.z],money:state.money,tod:state.tod}));
  $('bar').style.width='100%';$('loadbox').hidden=true;$('startbox').hidden=false;
  $('play').onclick=()=>{state.started=true;$('intro').hidden=true;$('hud').hidden=false;initAudio();state.lv1=0;updateCamera(1);window.focus();canvas.focus();toast('Press F to drive. Press E to talk. Press M for the map.')};
  requestAnimationFrame(loop);
  window.GAME={state,player,cam,cars,people,places,rooms,interacts,travel,onKey,keys,acceptJob};
 }catch(err){console.error(err);$('loadmsg').textContent='Could not start the game: '+err.message}
}
main();
