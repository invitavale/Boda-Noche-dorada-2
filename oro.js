{
/* =========================================================
   Oro líquido: entrada animada.
   Para otra pareja solo se cambian las iniciales.
   ========================================================= */
const CONFIG={iniciales:['N','&','N']};
const $=i=>document.getElementById(i),esc=$('introVideo'),cv=$('oroLienzo'),avisa=n=>esc.dispatchEvent(new CustomEvent(n));
const gl=cv.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'high-performance'});
const NS=14;
const RUI=`
float h1(float p){return fract(sin(p*127.1)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rui(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float r1(float x){float i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(h1(i),h1(i+1.),f);}
float f3(vec2 p){return rui(p)*.55+rui(p*2.1+5.)*.3+rui(p*4.3+9.)*.15;}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*rui(p);p=mat2(.8,.6,-.6,.8)*p*2.07+3.1;a*=.5;}return s;}
`;
const V=`#version 300 es
layout(location=0) in vec2 q;out vec2 vP;uniform float uAsp;void main(){vP=vec2(q.x*uAsp,q.y);gl_Position=vec4(q,0,1);}`;
// mármol: se calcula una vez y queda guardado. rgb = piedra, a = veta de oro
const FM=`#version 300 es
precision highp float;in vec2 vP;out vec4 O;uniform float uAsp,uPx;uniform vec4 uCaja;`+RUI+`
float veta(vec2 p,float w){float n=fbm(p),e=.004;vec2 g=vec2(fbm(p+vec2(e,0))-n,fbm(p+vec2(0,e))-n)/e;float l=length(g);return smoothstep(w,0.,abs(n-.47)/max(l,.30))*smoothstep(.30,.75,l);}
void main(){vec2 p=vP*1.25+vec2(3.7,1.9);vec2 w=vec2(fbm(p*1.3),fbm(p*1.3+9.))-.5;float n=fbm(p*1.15+w*2.3+4.);
  float b=.0050+.0215*smoothstep(.44,.76,n)+.0070*smoothstep(.5,.8,fbm(p*3.2+w*3.));b+=(h21(gl_FragCoord.xy)-.5)*.0030;
  float v=veta(p*.72+w*1.1+20.,.0050)*smoothstep(.44,.62,fbm(p*.9+31.));v=max(v,veta(p*1.35+w*1.4+50.,.0024)*smoothstep(.50,.64,fbm(p*1.3+77.))*.6);
  vec2 q=(vP-uCaja.xy)/uCaja.zw;v*=mix(.10,1.,smoothstep(.75,1.25,length(q*vec2(.9,1.))));
  // sombra clara alrededor de la veta, como piedra translúcida
  float hv=veta(p*.72+w*1.1+20.,.045)*smoothstep(.44,.62,fbm(p*.9+31.));
  O=vec4(vec3(b)*vec3(1.,.965,.93)+hv*vec3(.014,.009,.0045),v);}`;
const F=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 vP;out vec4 O;
uniform float uT,uAsp,uPx,uLleno,uTecho,uSol,uVeta,uAbre,uXg,uTalla,uIn,uBar;uniform vec2 uLuz;uniform vec4 uCaja;uniform vec4 uS[${NS}];uniform vec3 uB[${NS}];uniform sampler2D uMar,uLet;
`+RUI+`
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float corte(float y){float l=smoothstep(.16,.62,abs(y-uCaja.y));return uXg+(r1(y*1.7+3.)-.5)*.30*l+(r1(y*5.3+8.)-.5)*mix(.022,.085,l)+(r1(y*17.+2.)-.5)*.013+(r1(y*41.)-.5)*.0022;}
vec4 let(vec2 p){vec2 u=(p-uCaja.xy)/uCaja.zw*.5+.5;u.y=1.-u.y;vec2 c=clamp(u,.004,.996);vec4 t=texture(uLet,c);t.x-=length((u-c)*uCaja.zw*2.);return t;}
// profundidad del oro en un punto: positiva dentro, negativa fuera
float campo(vec2 p){float d=-1.;
  if(uLleno>0.){vec4 l=let(p);float fr=(uLleno*1.45-l.y)*l.z;float bor=.004*smoothstep(.75,1.,uLleno);d=smin(l.x+bor,fr,.030);}
  if(uSol<1.){
    if(uTecho>-.05){float y=1.-uTecho*(.030+.018*sin(p.x*15.+1.)+.011*sin(p.x*33.+uT*.8)+.006*sin(p.x*71.));d=smax(d,p.y-y,.05);}
  }
  for(int i=0;i<${NS};i++){vec4 s=uS[i];if(s.w<=0.)continue;float dx=abs(p.x-s.x);if(dx>s.w*3.+.03){d=max(d,-length(vec2(dx-s.w,max(max(s.z-p.y,p.y-s.y),0.))));continue;}vec3 b=uB[i];
    float x=p.x-s.x-.007*sin(p.y*7.+s.x*20.+uT*.7)*b.y;float ar=s.y-p.y,ab=p.y-s.z;
    float w=s.w*(.50+.10*b.y*sin(p.y*26.+uT*8.+s.x*9.)+.06*b.y*sin(p.y*61.+uT*13.)+.9*exp(-ar*ar*400.)*b.z);
    w*=smoothstep(0.,.10,ar+.02);
    float h=min(w-abs(x),min(ar,ab-s.w*.9));                      // hilo
    float g=s.w*(.62+.62*b.x);vec2 c=vec2(x,p.y-(s.z+g));c.y*=c.y>0.?mix(1.,.62,b.x):1.;float gt=g-length(c); // gota de la punta
    d=smax(d,smax(h,gt,s.w*1.1),.020);}
  if(uVeta>0.){float al=abs(p.y-uCaja.y)/1.35;float cre=smoothstep(0.,.10,uVeta*1.12-al);float c=corte(p.y);float r=(.0062+.0035*r1(p.y*23.)+.0025*uBar)*cre-abs(p.x-c)*.86;if(cre>0.)d=smax(d,r,.010);}
  return d;}
float alto(float d,vec2 p){float R=.042,s=clamp(d/R,0.,1.);float h=R*sqrt(max(0.,1.-(1.-s)*(1.-s)));
  float vivo=1.-uSol;h+=(rui(vec2(p.x*20.,p.y*8.+uT*2.6))*.0040+rui(vec2(p.x*46.,p.y*21.+uT*5.))*.0013)*vivo*s;h+=(f3(p*6.)*.0026)*s*uSol+.020*smoothstep(.02,.10,d)*f3(vec2(p.x*7.,p.y*13.+uT*.6))*vivo;return h;}
vec3 rampa(float v){v=clamp(v,0.,1.);vec3 c=mix(vec3(.030,.011,.002),vec3(.23,.095,.018),smoothstep(0.,.25,v));c=mix(c,vec3(.60,.32,.075),smoothstep(.20,.50,v));c=mix(c,vec3(.92,.62,.22),smoothstep(.45,.72,v));return mix(c,vec3(1.,.90,.66),smoothstep(.70,1.,v));}
// salón oscuro con luces cálidas reflejado en el metal
vec3 oro(vec3 N,vec2 p){vec2 r=N.xy*1.75+p*vec2(.42,.30)+uLuz*.5;
  float e=.27+.22*sin(r.x*3.0+.6)+.20*sin(r.y*4.1+r.x*1.3+.9);
  e+=.62*exp(-pow((r.y-.98-.22*r.x)/.24,2.))+.40*exp(-pow((r.x+.92)/.15,2.))+.30*exp(-pow((r.x-1.15)/.10,2.))-.26*exp(-pow((r.y+.30)/.20,2.));
  vec3 c=rampa(e);vec3 L=normalize(vec3(-.45+uLuz.x,.62+uLuz.y,.66));float s=max(dot(N,normalize(L+vec3(0,0,1))),0.);
  c+=vec3(1.,.93,.76)*(pow(s,150.)*1.6+pow(s,26.)*.16);
  c+=vec3(1.,.86,.55)*exp(-pow((p.x*.8+p.y-uBar*3.6+1.7)/.13,2.))*smoothstep(0.,.1,uBar)*(1.-smoothstep(.9,1.,uBar))*.11;return c;}
vec3 fin(vec3 x){x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}
void main(){vec2 p=vP;float al=1.;vec3 suma=vec3(0);
  if(uAbre>0.){ // las dos losas se apartan
    float c=corte(p.y),a=uAbre*(1.+.10*p.y),iz=c-a,de=c+a;
    if(p.x<iz)p.x+=a;else if(p.x>de)p.x-=a;else{float m=min(p.x-iz,de-p.x);float so=.72*exp(-m/.060)*(1.-smoothstep(.5,1.6,uAbre));float g=exp(-m/.028)*.34+exp(-m/.15)*.13;
      float bri=1.-smoothstep(.0,.26,uAbre);bri*=.55+.45*smoothstep(0.,.03,m);O=vec4(vec3(1.,.70,.32)*g*(1.-bri)+mix(vec3(1.,.80,.48),vec3(1.,.96,.86),smoothstep(0.,.025,m))*bri,max(so*(1.-bri),bri));return;}}
  vec4 m=texture(uMar,vec2(p.x/uAsp,p.y)*.5+.5);vec3 c=m.rgb;
  // pulido: reflejo de un ventanal que se pasea
  float z=p.x*1.1+p.y*.36;float re=exp(-pow((z+.42-uLuz.x*1.6)/.13,2.))*.60+exp(-pow((z+.20-uLuz.x*1.6)/.030,2.))*.35+exp(-pow((z-.62-uLuz.x*1.2)/.20,2.))*.28;c+=vec3(.026,.024,.022)*re*(1.-.35*rui(p*3.));
  // vetas doradas
  float vb=.35+.65*smoothstep(.35,.95,sin(p.x*5.+p.y*3.4+uLuz.x*9.+uT*.25)*.5+.5);c=mix(c,rampa(.34+.55*vb*rui(p*37.)+.18*vb),m.a*.92);
  vec4 l=let(p);float px=uPx;
  // letras talladas en la piedra
  if(l.x>-.02&&uTalla>0.){float e=.0035;vec2 g=vec2(let(p+vec2(e,0)).x-l.x,let(p+vec2(0,e)).x-l.x)/e;float ins=smoothstep(-px,px,l.x);float bis=1.-smoothstep(.0,.013,l.x);float lu=dot(g,normalize(vec2(-.6,.8)));
    vec3 t=c*.42+vec3(.05,.036,.02)*bis*max(-lu,0.)*2.6;t*=1.-.55*bis*max(lu,0.);c=mix(c,t,ins*uTalla);c+=vec3(.62,.40,.15)*smoothstep(.0038,.0,abs(l.x))*(.30+.62*max(-lu,0.)*vb)*uTalla;}
  float d=campo(p);
  if(d>-.20){ // sombra y resplandor del oro sobre la piedra
    float ds=campo(p+vec2(-.006,.016));c*=1.-.62*smoothstep(-.022,.010,ds);c+=vec3(1.,.50,.14)*(exp(min(d,0.)/.020)*.060+exp(min(d,0.)/.075)*.030)*(1.-.4*uSol);}
  if(d>-px*1.5){float e=.0030;float h=alto(d,p);vec2 q=vec2(alto(campo(p+vec2(e,0)),p+vec2(e,0))-h,alto(campo(p+vec2(0,e)),p+vec2(0,e))-h)/e;q=clamp(q,-5.,5.);
    vec3 N=normalize(vec3(-q,1.));vec3 o=oro(N,p);o*=.55+.45*smoothstep(0.,.006,d);c=mix(c,o,smoothstep(-px,px*.7,d));}
  c*=1.-.35*smoothstep(.6,1.5,length(p*vec2(.62/max(uAsp,.45),.85)));
  c+=(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)*.006;O=vec4(fin(c*1.12)*uIn,1.);}`;
const VPt=`#version 300 es
layout(location=0) in vec4 a;uniform float uN,uAsp,uDpr,uXg,uT;out float vA,vC;
void main(){float t=(uN-a.y*1.7)/(1.3+1.7*a.w),g=a.x*6.283;float y=a.x*2.3-1.15;vec2 p=vec2(uXg+(a.z-.5)*(.10+1.5*max(t,0.)*uAsp)+.03*sin(g*3.+t*7.),y+.10*t-.22*t*t+.03*sin(g+t*6.));
 vA=(t>0.&&t<1.)?smoothstep(0.,.1,t)*pow(1.-t,1.2)*(.45+.55*sin(g*5.+uT*(5.+8.*a.w))):0.;vC=a.w;gl_Position=vA>0.?vec4(p.x/uAsp,p.y,0,1):vec4(2,2,2,1);gl_PointSize=uDpr*(2.+13.*a.w*a.w*a.w*a.w);}`;
const FPt=`#version 300 es
precision highp float;in float vA,vC;out vec4 O;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);float a=(exp(-r*6.)+.9*exp(-r*34.)+.4*exp(-abs(q.x*q.y)*80.)*(1.-r))*smoothstep(1.,.6,r)*max(vA,0.);O=vec4(mix(vec3(1.,.70,.30),vec3(1.,.90,.68),vC)*a,a*.3);}`;

const mz=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},ms=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*x*(x*(x*6-15)+10)},mix=(a,b,t)=>a+(b-a)*t,sat=x=>Math.min(1,Math.max(0,x));
if(!gl||!gl.getExtension('OES_texture_float_linear')&&false){
  esc.classList.add('sin-webgl','listo');window.oro={};const n=document.createElement('div');n.className='oro-respaldo';n.textContent=CONFIG.iniciales.join(' ');esc.append(n);
  esc.addEventListener('click',()=>{avisa('oro:abre');avisa('oro:portada');esc.classList.add('ido');setTimeout(()=>avisa('oro:fin'),1300)},{once:true});
}else{
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);const c={};return{p,u:n=>n in c?c[n]:c[n]=gl.getUniformLocation(p,n)}};
const PM=prog(V,FM),P=prog(V,F),PP=prog(VPt,FPt);
const vao=(d,n)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,n,gl.FLOAT,false,0,0);return v};
const vQ=vao([-1,-1,1,-1,-1,1,1,1],2),NP=700,vP=vao(Array.from({length:NP*4},Math.random),4);
const tex=u=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);return t};
const tM=tex(0),tL=tex(1),fb=gl.createFramebuffer();
let asp,dpr,cal=1,caja,xg=0,contactos=[],bajos=[],armado='';

/* distancia exacta al borde (dos pasadas) */
function edt(m,w,h){const I=1e9,f=new Float32Array(w*h);for(let i=0;i<f.length;i++)f[i]=m[i]?0:I;const n=Math.max(w,h),v=new Int32Array(n),z=new Float32Array(n+1),g=new Float32Array(n);
  const una=(of,st,n)=>{let k=0;v[0]=0;z[0]=-I;z[1]=I;for(let i=0;i<n;i++)g[i]=f[of+i*st];for(let q=1;q<n;q++){let s;do{const r=v[k];s=(g[q]+q*q-g[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=I}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const r=v[k];f[of+q*st]=(q-r)*(q-r)+g[r]}};
  for(let x=0;x<w;x++)una(x,w,h);for(let y=0;y<h;y++)una(y*w,1,w);return f.map(Math.sqrt)}
/* letras: forma, y por dónde avanza el oro dentro de cada trazo */
function hacerLetras(){const ancho=Math.min(asp*2*.78,.98),RW=ancho/2+.05,RH=RW*.62,W=720,H=Math.round(W*RH/RW),px=2*RW/W;caja=[0,.03,RW,RH];
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.textBaseline='alphabetic';g.textAlign='left';
  const [A,S,B]=CONFIG.iniciales,fa=z=>`700 ${z}px "Playfair Display", serif`,fs=z=>`italic 600 ${z}px "Cormorant Garamond", serif`;
  let z=H*.92;const med=()=>{g.font=fa(z);const a=g.measureText(A),b=g.measureText(B);g.font=fs(z*.50);const s=g.measureText(S);const w=m=>m.actualBoundingBoxLeft+m.actualBoundingBoxRight,ga=z*.105;return{a,b,s,w,ga,t:w(a)+w(b)+w(s)+2*ga,al:Math.max(a.actualBoundingBoxAscent,b.actualBoundingBoxAscent),ba:Math.max(a.actualBoundingBoxDescent,b.actualBoundingBoxDescent)}};
  let m=med();z*=Math.min((W*.90)/m.t,(H*.86)/(m.al+m.ba));m=med();const y=H/2+(m.al-m.ba)/2;let x=(W-m.t)/2;
  const T=new Float32Array(W*H*4),tot=new Uint8Array(W*H),glifos=[];
  for(const[t,f,e,dy]of[[A,fa(z),m.a,0],[S,fs(z*.5),m.s,-z*.10],[B,fa(z),m.b,0]]){g.clearRect(0,0,W,H);g.font=f;g.fillStyle=g.strokeStyle='#fff';g.lineJoin='round';g.fillText(t,x+e.actualBoundingBoxLeft,y+dy);g.lineWidth=t===S?z*.022:z*.010;g.strokeText(t,x+e.actualBoundingBoxLeft,y+dy);
    const d=g.getImageData(0,0,W,H).data,k=new Uint8Array(W*H);for(let i=0;i<k.length;i++)if(d[i*4+3]>127)k[i]=tot[i]=1;glifos.push({k,x0:x,x1:x+m.w(e),s:t===S});x+=m.w(e)+m.ga}
  xg=((glifos[1].x1+glifos[2].x0)/2-W/2)*px;contactos=[];bajos=[];
  const An=new Float32Array(W*H),Lm=new Float32Array(W*H).fill(.4);
  for(const G of glifos){const k=G.k;let top=H,bot=0;for(let i=0;i<k.length;i++)if(k[i]){const y=i/W|0;if(y<top)top=y;if(y>bot)bot=y}
    const tramos=(Y,mn)=>{const r=[];let a=-1;for(let x=0;x<=W;x++){const o=x<W&&k[Y*W+x];if(o&&a<0)a=x;if(!o&&a>=0){if(x-a>mn)r.push([(a+x)/2,x-a]);a=-1}}return r};
    const tt=tramos(Math.min(H-1,top+Math.round(z*.05)),z*.02).sort((a,b)=>b[1]-a[1]).slice(0,G.s?1:2).sort((a,b)=>a[0]-b[0]),bb=tramos(Math.max(0,bot-Math.round(z*.04)),z*.03).sort((a,b)=>b[1]-a[1]).slice(0,1);
    const sem=[];for(const[cx]of tt){contactos.push([(cx-W/2)*px,caja[1]+(H/2-top)*px,G.s?.0085:.0145]);sem.push(Math.round(top+z*.05)*W+Math.round(cx))}
    if(!G.s)for(const[cx,an]of bb)bajos.push([(cx-W/2)*px,caja[1]+(H/2-bot)*px,an*px]);
    // recorrido por dentro del trazo (cubetas)
    const D=new Float32Array(W*H).fill(1e9),Q=[[]];for(const s of sem){D[s]=0;Q[0].push(s)}let mx=1;const ve=[[1,1],[-1,1],[W,1],[-W,1],[W+1,1.414],[W-1,1.414],[-W+1,1.414],[-W-1,1.414],[2*W+1,2.236],[2*W-1,2.236],[-2*W+1,2.236],[-2*W-1,2.236],[W+2,2.236],[W-2,2.236],[-W+2,2.236],[-W-2,2.236]];
    for(let q=0;q<Q.length;q++){const l=Q[q];if(!l)continue;for(let i=0;i<l.length;i++){const c=l[i],v=D[c];if((v|0)!==q)continue;if(v>mx)mx=v;for(const[o,w]of ve){const n=c+o;if(n<0||n>=k.length||!k[n])continue;const e=v+w;if(e<D[n]-1e-3){D[n]=e;(Q[e|0]||=[]).push(n)}}}}
    const bor=[];for(let i=0;i<k.length;i++)if(k[i]){An[i]=D[i]<1e8?D[i]/mx:1;Lm[i]=mx*px;bor.push(i)}
    let fr=bor;const vis=k.slice();while(fr.length){const nx=[];for(const c of fr)for(const o of[1,-1,W,-W]){const n=c+o;if(n>=0&&n<vis.length&&!vis[n]){vis[n]=1;An[n]=An[c];Lm[n]=Lm[c];nx.push(n)}}fr=nx}}
  const de=edt(tot.map(v=>1-v),W,H),fu=edt(tot,W,H);for(let i=0;i<W*H;i++){T[i*4]=(de[i]-fu[i])*px;T[i*4+1]=An[i];T[i*4+2]=Lm[i];T[i*4+3]=1}
  // suaviza un poco: quita el escalón de los píxeles
  for(let pa=0;pa<4;pa++)for(const ch of[0,1])for(const st of[4,W*4]){const o=T.slice();for(let i=st+ch;i<T.length-st;i+=4)T[i]=(o[i-st]+2*o[i]+o[i+st])/4}
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tL);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.FLOAT,T)}
function medir(){const w=esc.clientWidth,h=esc.clientHeight;if(!w||!h)return;dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(1.5e6/(w*h)))*cal;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);asp=w/h;const n=w+'x'+(h/60|0);
  if(n!==armado){armado=n;hacerLetras();plan();const W=Math.min(1600,Math.round(w*Math.min(devicePixelRatio||1,2))),H=Math.min(2600,Math.round(h*Math.min(devicePixelRatio||1,2)));
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tM);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tM,0);gl.viewport(0,0,W,H);gl.disable(gl.BLEND);gl.useProgram(PM.p);gl.uniform1f(PM.u('uAsp'),asp);gl.uniform4fv(PM.u('uCaja'),caja);gl.bindVertexArray(vQ);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}}

/* ---------- línea de tiempo ---------- */
let T=0,t0=-1,portada=false,mx=0,my=0,sx=0,sy=0,hilos=[];const FINZ=5.7,S=new Float32Array(NS*4),B=new Float32Array(NS*3);
function plan(){hilos=contactos.map(([x,y,w],i)=>({x,y,w:w*Math.min(1,asp/.40),i:.02+.13*((i*.618)%1),d:.80+.10*((i*.37)%1),tipo:0}));
  // goteras cortas que no llegan a las letras
  for(const[f,l,w]of[[-.88,.62,.013],[-.36,.70,.0095],[.44,.55,.0125],[.93,.66,.010]]){const x=f*asp;if(hilos.every(h=>Math.abs(h.x-x)>.055))hilos.push({x,y:l,w,i:.05+.2*Math.abs(f),d:1.3,tipo:1})}
  bajos.forEach(([x,y],i)=>hilos.push({x,y:y+.02,l:.075+.06*i,w:.0072+.0015*i,i:2.0+.18*i,d:1.1,tipo:2}));hilos=hilos.slice(0,NS)}
function avanza(dt){T+=dt;sx+=(mx-sx)*Math.min(1,dt*3);sy+=(my-sy)*Math.min(1,dt*3);if(T>.7)esc.classList.add('listo');const n=t0<0?-1:T-t0;S.fill(0);B.fill(0);
  if(n>=0)hilos.forEach((h,i)=>{let a=1.10,b,g=1,o=1,te=1;
    if(h.tipo<2){const u=sat((n-h.i)/h.d),q=h.tipo?1-Math.pow(1-u,2.2):u*u*(1.7-.7*u);if(u<=0)return;b=mix(1.02,h.y-(h.tipo?0:h.w*.8),q);
      if(!h.tipo){g=1-mz(.85,1.0,u);const v=sat((n-1.75-h.i)/.62);a=mix(1.10,h.y+.004,v*v*(1.6-.6*v));te=1-mz(0,.2,v);if(v>=1)return}
      else{const v=Math.max(0,n-1.75-h.i);b-=4.2*v*v;a-=Math.max(0,v-.08)**2*5.6;if(a<b+.02)a=b+.02;if(b<-1.2)return}}
    else{const u=sat((n-h.i)/h.d);if(u<=0)return;const q=1-Math.pow(1-u,2.6);a=h.y;b=h.y-.02-h.l*q;o=0;te=.4;g=.35+.65*mz(.2,.9,u)}
    S.set([h.x,a,b,h.w],i*4);B.set([g,o*(1-mz(2.2,2.7,n)),te],i*3)});
  if(n>3.05&&!portada){portada=true;avisa('oro:portada')}}
function pintar(){const n=t0<0?-1:T-t0;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.BLEND);gl.useProgram(P.p);const f=(k,v)=>gl.uniform1f(P.u(k),v);
  const tre=n>2.85&&n<3.3?Math.sin(n*95)*.0012*(1-Math.abs(n-3.05)/.25):0,ab=Math.max(0,ms(3.0,5.45,n)*(asp+.62)+mz(2.98,3.25,n)*.012+tre);
  f('uT',T);f('uAsp',asp);f('uPx',1/cv.height*1.1);f('uLleno',n<.6?0:mz(.55,2.25,n)*.35+.65*sat((n-.72)/1.35));f('uTecho',n<0?-1:mix(0,1,mz(0,.55,n))*(1-mz(1.65,2.25,n))*1.5-.06-mz(1.9,2.3,n)*.2);f('uSol',mz(2.1,2.9,n));f('uVeta',sat((n-2.45)/.62));f('uAbre',n>2.98?ab:0);f('uXg',xg);f('uTalla',1);f('uIn',mz(0,.8,T));f('uBar',sat((n-2.3)/1.0));
  gl.uniform2f(P.u('uLuz'),sx*.20+Math.sin(T*.42)*.12,sy*.14+Math.cos(T*.33)*.07);gl.uniform4fv(P.u('uCaja'),caja);gl.uniform4fv(P.u('uS[0]'),S);gl.uniform3fv(P.u('uB[0]'),B);gl.uniform1i(P.u('uMar'),0);gl.uniform1i(P.u('uLet'),1);
  gl.bindVertexArray(vQ);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(n>2.5){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(PP.p);gl.uniform1f(PP.u('uN'),n-2.8);gl.uniform1f(PP.u('uT'),T);gl.uniform1f(PP.u('uAsp'),asp);gl.uniform1f(PP.u('uDpr'),dpr);gl.uniform1f(PP.u('uXg'),xg);gl.bindVertexArray(vP);gl.drawArrays(gl.POINTS,0,NP)}}
let ant=0,len=0,cu=0;const prueba=location.hash==='#prueba';
function cuadro(k){if(prueba)return;const dt=Math.min(.05,(k-ant)/1000||.016);ant=k;avanza(dt);pintar();len+=dt;if(++cu===30){if(len/cu>.024&&cal>.55){cal*=.8;medir();pintar()}len=cu=0}
  if(t0>=0&&T-t0>FINZ){avisa('oro:fin');return}requestAnimationFrame(cuadro)}
function abrir(){if(T<.5||t0>=0)return;t0=T;esc.classList.add('abierto');avisa('oro:abre')}
esc.addEventListener('click',abrir);esc.addEventListener('pointermove',e=>{mx=e.clientX/esc.clientWidth*2-1;my=1-e.clientY/esc.clientHeight*2});
addEventListener('resize',()=>caja&&medir());
cv.addEventListener('webglcontextlost',()=>{if(!cv.isConnected)return;avisa('oro:portada');avisa('oro:fin')});
function reinicio(){T=0;t0=-1;portada=false;esc.classList.remove('abierto','ido')}
Promise.race([Promise.all([document.fonts.load('700 80px "Playfair Display"',CONFIG.iniciales.join('')),document.fonts.load('italic 600 80px "Cormorant Garamond"','&')]),new Promise(r=>setTimeout(r,3000))]).then(()=>{medir();esc.classList.add('con-tela');window.oro={avanza,pintar,abrir,reinicio,arranca:()=>requestAnimationFrame(cuadro)};requestAnimationFrame(cuadro)});
}
}
