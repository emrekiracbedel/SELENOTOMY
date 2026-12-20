'use strict';
// ───────────── yüzeye yapışık semboller ─────────────
// Harf ızgarasından bağımsız ikinci katman: her malzemenin kendi sembolü ve sıklığı var.
// Kökler gövdenin yüzeyinde durur, bedenle birlikte hareket eder; ışığı sahneden okurlar.
// Çimen öbek öbek biter. Her bıçak kökünden ucuna kavislenen, uca doğru incelen bir şerittir: dibi karanlık, ucu aydınlık.
// Rüzgârda eğilir, yanından geçene yol verir. Çiçekler ve başaklar da sapın ucunda durur, zoom'da yerinden oynamaz.
const makeStrokes = (gl, prog, COMMON) => {
  const s = {}, NR = 7000, P = {}, roots = []; let parts = [], nP = 0, lines = new Float32Array(10 * 4096), nL = 0, lineBuf, lineVao, grassBuf, grassVao, chunks = [];
  const HEAD = COMMON + `
precision highp sampler2D; uniform mat4 uVP; uniform vec2 uVpx; uniform vec4 uLin; uniform sampler2D uC,uTi,uD; uniform float uT,uPx;
float lz(float d){ return uLin.x>.5?(uLin.y*uLin.z/(uLin.z-d*(uLin.z-uLin.y))):d*uLin.w; }
const vec2 Q[4]=vec2[4](vec2(0.,-1.),vec2(1.,-1.),vec2(0.,1.),vec2(1.,1.));
out vec2 vQ; out vec4 vC; flat out float vK; flat out vec2 vS;
void off(){ gl_Position=vec4(2.,2.,2.,1.); vQ=vec2(0.); vC=vec4(0.); vK=0.; vS=vec2(1.); }
// iki dünya noktası arasına w piksel kalınlığında şerit
void seg(vec3 A,vec3 B,float w){ vec4 a=uVP*vec4(A,1.),b=uVP*vec4(B,1.); if(a.w<.1||b.w<.1){ off(); return; } vec2 pa=a.xy/a.w*.5*uVpx,pb=b.xy/b.w*.5*uVpx,d=pb-pa; float L=max(length(d),.01); d/=L; if(L<1.6*uPx){ pb=pa+d*1.6*uPx; L=1.6*uPx; }
  vec2 q=Q[gl_VertexID]; float r=w*.5+.7; vec2 p=mix(pa-d*.6,pb+d*.6,q.x)+vec2(-d.y,d.x)*q.y*r; vec4 m=mix(a,b,q.x); gl_Position=vec4(p/uVpx*2.*m.w,m.z,m.w); vQ=q; vS=vec2(L,r); }
// dünyadaki bir noktaya, yarıçapı r dünya birimi olan çiçek. Uzaklaşınca en az m piksel kalır, çok yakından irileşmez
void cicek(vec3 A,float r,float m){ vec4 a=uVP*vec4(A,1.); if(a.w<.1){ off(); return; } float R=max(m,r*length(vec3(uVP[0][0],uVP[1][0],uVP[2][0]))*.5*uVpx.x/a.w); R=min(R,uLin.x>.5?m*1.5:uVpx.y*.0065)+1.; vec2 q=Q[min(gl_VertexID,3)]*vec2(2.,1.)-vec2(1.,0.); gl_Position=vec4((a.xy/a.w*.5*uVpx+q*R)/uVpx*2.*a.w,a.z,a.w); vQ=q; vS=vec2(R); }
`;
  const VS_S = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aT;
uniform vec4 uA,uB,uE; uniform vec3 uCam,uFlow,uTint; uniform float uN,uDen,uLen,uWid,uKind,uSeed,uRed,uDark; uniform vec2 uGr;
void main(){
  float i=float(gl_InstanceID),h=(i+.5)/uN; vec3 a=vec3(uA.x,uB.x,uE.x),b=vec3(uA.y,uB.y,uE.y),c=vec3(uA.z,uB.z,uE.z); vec4 p=vec4(aP,1.); vec3 W=vec3(dot(uA,p),dot(uB,p),dot(uE,p));
  vec3 tv=cross(aN,aT),wa=a*aT.x+b*aT.y+c*aT.z,wb=a*tv.x+b*tv.y+c*tv.z; float f=length(cross(wa,wb)); if(h>uDen*f){ off(); return; }
  vec3 N=normalize(a*aN.x/max(dot(a,a),1e-7)+b*aN.y/max(dot(b,b),1e-7)+c*aN.z/max(dot(c,c),1e-7)); float nv=dot(N,uCam); if(nv<(uKind>2.5?-.3:.02)){ off(); return; }
  vec3 gu=normalize(b),gh=cross(N,gu); if(length(gh)<.35){ gh=vec3(uCam.z,0.,-uCam.x); gh-=N*dot(gh,N); } gh=normalize(gh); gu=cross(gh,N); if(gu.y<0.){ gu=-gu; gh=-gh; } if(dot(gh,vec3(uCam.z,0.,-uCam.x))<0.) gh=-gh; vec2 id=vec2(i,uSeed);
  if(uKind<2.5){ vec3 o0=vec3(uA.w,uB.w,uE.w),d=W-o0; float y=dot(d,gu),x=dot(d,gh),row=floor(y/uGr.y),sf=.5*mod(row,2.),c=floor(x/uGr.x+sf); W+=gu*((row+.5)*uGr.y-y)+gh*((c+.5-sf)*uGr.x-x); id=vec2(c+31.*floor(N.x*3.+.5),row+17.*floor(N.z*3.+.5)); }
  vec4 cp=uVP*vec4(W+N*.02,1.); vec3 sp=cp.xyz/cp.w*.5+.5; if(cp.w<.1||sp.x<0.||sp.y<0.||sp.x>1.||sp.y>1.){ off(); return; }
  ivec2 sz=textureSize(uC,0),q=ivec2(sp.xy*vec2(sz)); float ds=lz(texelFetch(uD,q,0).r),dw=lz(sp.z); if(dw>ds+.16){ off(); return; }
  vec4 C=texelFetch(uC,q,0); if(C.b<.4&&uKind<2.5){ off(); return; } float l=C.b>.4?C.r:.2; float r1=h21(id*.371+7.1),r2=h21(id*.713+3.3),r3=h21(id.yx*.557+9.); if(l<.03+r1*uDark){ off(); return; }
  float br=min(1.25,pow(l,1.7)*1.8); vec3 col=uTint; float rd=max(uRed,C.g); col=mix(col,vec3(.95,.12,.16),smoothstep(.12,.6,rd)); vec3 up=normalize(b),dir; float L=uLen*(.75+.5*r2),w=uWid;
  if(uKind>2.5){ vec3 fl=uFlow+vec3(r1-.5,r2-.5,r3-.5)*.75; fl-=N*dot(fl,N)*.9; dir=normalize(normalize(fl)+N*(.28+.4*r3)+vec3(0.,sin(uT*2.2+W.x*3.+W.z*2.)*.07,0.)); L*=.6+.95*r3; br*=.62+.6*r1; col=mix(col*vec3(.78,.6,.5),col*1.12,clamp(br*.8+r1*.35,0.,1.)); }
  else if(uKind>1.5){ dir=normalize(gu+gh*(r1-.5)*.5); L=uGr.y*(.55+.35*r2); W-=dir*L*.5; br*=.75+.5*r3; }
  else { dir=gh; L=uGr.x*.82; W-=dir*L*.5; br*=.82+.36*r3; }
  seg(W,W+dir*L,w); vK=uKind; vC=vec4(col*br,1.);
}`;
  // aG: kök ve tür (0 bıçak, 2 yaprak, 4 çiçek, 6 başak; küsuratı rastgele), aH: boy, yön, eğim, renk
  const VS_G = HEAD + `
layout(location=0) in vec4 aG; layout(location=1) in vec4 aH; uniform vec4 uPush[10]; uniform float uS,uKal;
bool bak(vec3 P,float pay,out ivec2 q){ vec4 c=uVP*vec4(P,1.); vec3 s=c.xyz/c.w*.5+.5; ivec2 sz=textureSize(uC,0); q=clamp(ivec2(s.xy*vec2(sz)),ivec2(0),sz-1); return lz(s.z)<=lz(texelFetch(uD,q,0).r)+pay; }
void main(){
  vec3 W=aG.xyz; float r=fract(aG.w),r2=fract(aG.w*7.31),r3=fract(aG.w*31.7);
  vec4 cp=uVP*vec4(W+vec3(0.,.02,0.),1.); vec2 sp=cp.xy/cp.w*.5+.5; if(cp.w<.1||sp.x<-.04||sp.y<-.16||sp.x>1.04||sp.y>1.02){ off(); return; }
  float H=aH.x*1.6; ivec2 q; if(!bak(W+vec3(0.,.02,0.),.22,q)&&(aG.w>=2.&&aG.w<4.||!bak(W+vec3(0.,H,0.),.05,q))){ off(); return; } // kökü örtülü bıçağın ucu görünüyorsa ışığı oradan okur
  vec4 C=texelFetch(uC,q,0),T=texelFetch(uTi,q,0); float l=C.b>.1?.2:C.r; if(l<.035){ off(); return; }
  if(aG.w>=2.&&aG.w<4.){ float br=min(1.1,pow(l,1.35)*1.75)*(.35+.95*r3); vec3 d=normalize(vec3(r-.5+sin(uT*1.4+W.x*.8+W.y)*.16,-.8,r2-.5+cos(uT*1.1+W.z*.8)*.12)),dv=dalga(W); if(dv.z>0.) d=normalize(d+vec3(W.x-uDl.x,0.,W.z-uDl.y)/max(length(W.xz-uDl.xy),.1)*dv.y*.8); seg(W,W+d*(.12+.2*r2),1.15*uPx); vK=2.; vC=vec4(mix(T.rgb*vec3(.62,.72,.82),T.rgb*vec3(1.08,1.04,.9),r)*br,1.); return; }
  int cl=int(T.a*255.+.5)/16; if(cl!=1&&C.g<.2) T.rgb=vec3(.24,.6,.45);
  // yön: kendi eğimi, üstüne yürüyen rüzgâr, üstüne yanından geçenler
  float an=aH.y*6.28318,eg=aH.z*1.2,wd=sin(W.x*.55+W.z*.35-uT*1.5)*.5+(ns(W.xz*.9+vec2(uT*.5,0.))-.5)*1.3; vec3 up=vec3(0.,1.,0.),d=normalize(vec3(sin(an)*sin(eg),cos(eg),cos(an)*sin(eg))+vec3(.7071,0.,-.7071)*(wd*.36+sin(uT*3.1+r*40.)*.035));
  for(int i=0;i<10;i++){ vec2 v=W.xz-uPush[i].xy; float D=length(v); if(uPush[i].z>0.&&D<uPush[i].z){ float k=smoothstep(0.,.75,1.-D/uPush[i].z)*(.55+.45*r2),ya=(r3-.5)*1.9; vec2 n=v/max(D,.02); n=vec2(n.x*cos(ya)-n.y*sin(ya),n.x*sin(ya)+n.y*cos(ya)); d=normalize(mix(d,vec3(n.x,.12+.5*r,n.y),k)); H*=1.-.3*k; } if(uPush[i].w>0.){ float w=uPush[i].w,q=exp(-pow((D-w)*1.9,2.))*(1.-w/7.2); d=normalize(d+vec3(v.x/max(D,.02),-.25,v.y/max(D,.02))*q*2.4); } }
  vec3 dv=dalga(W); if(dv.z>0.){ d=normalize(d+vec3(W.x-uDl.x,0.,W.z-uDl.y)/max(length(W.xz-uDl.xy),.1)*dv.y*1.4+vec3(0.,max(0.,dv.y)*.5,0.)); W.y+=max(0.,dv.y)*.06; H*=1.+.12*dv.x; }
  // kavis: dibi dik çıkar, ucu yattığı yöne devrilir
  vec3 c=normalize(mix(up,d,.3+.5*(1.-clamp(d.y,0.,1.)))),B=W+c*H*.55,U=B+normalize(d+(d-c)*.9)*H*.5; U.y=max(U.y,W.y+.03);
  float isik=min(1.15,pow(l,1.1)*1.5);
  if(aG.w>=4.&&aG.w<6.){ cicek(U,.045,1.6*uPx); vK=r<.4?4.:r<.75?5.:6.; float br=pow(clamp(.35+l*1.4,0.,1.),1.3)*(uLin.x>.5?smoothstep(.05,.25,l):1.); vC=vec4(mix(r<.6?vec3(.95,.97,1.):vec3(.98,.86,.5),vec3(.93,.1,.13),smoothstep(.12,.6,C.g))*br,1.); return; }
  bool basak=aG.w>=6.; float t=float(gl_VertexID/2)/uS,yan=float(gl_VertexID%2)*2.-1.; vec3 P=mix(mix(W,B,t),mix(B,U,t),t),tg=mix(B-W,U-B,t); vec4 a=uVP*vec4(P,1.),b=uVP*vec4(P+tg*.1,1.); if(a.w<.1||b.w<.1){ off(); return; }
  vec2 pa=a.xy/a.w*.5*uVpx,e=b.xy/b.w*.5*uVpx-pa; float L=length(e); e=L>.001?e/L:vec2(0.,1.); float ppu=length(vec3(uVP[0][0],uVP[1][0],uVP[2][0]))*.5*uVpx.x/a.w;
  float w=basak?clamp(.042*ppu,1.8*uPx,4.6*uPx):clamp((.011+.009*r2)*ppu*uKal,.45*uPx,2.4*uPx*uKal),R=w*(basak?1.:1.-.8*t*t)+.8; gl_Position=vec4((pa+vec2(-e.y,e.x)*yan*R)/uVpx*2.*a.w,a.z,a.w); vQ=vec2(t,yan*R); vS=vec2(w,H*ppu*.8);
  if(basak){ vK=8.; vec3 ot=aH.w>.7?vec3(.92,.72,.4):vec3(.78,.9,.86); vC=vec4(mix(T.rgb*vec3(.2,.3,.32),mix(T.rgb,ot,.75),smoothstep(.2,.65,t))*isik*(.55+.5*r2),1.); return; }
  // ışık: dipte öbeğin gölgesi, uçta ay ışığı; kısa kalanlar uzunların gölgesinde, esintiyle yatan uçlar parlar
  vec3 uc=mix(T.rgb*vec3(.6,.78,.84),T.rgb*vec3(1.1,1.04,.84),aH.w); if(aH.w>.93) uc=mix(uc,vec3(.66,.6,.4),.6); float g=smoothstep(.15,.95,wd),y=t*(.68+.32*smoothstep(.1,.5,H));
  float ton=.3+.75*r3*r3+.35*step(.88,r); vec3 col=mix(T.rgb*vec3(.03,.06,.08),uc*ton,smoothstep(.12,1.,y))*(1.+.45*g*t)+uc*.28*smoothstep(.75,1.,t)*y*ton; vK=7.; vC=vec4(col*isik*1.32,1.);
}`;
  const VS_L = HEAD + `
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in vec4 aW;
void main(){ vec3 C=vec3(floor(aW.y/65536.),floor(mod(aW.y,65536.)/256.),mod(aW.y,256.))/255.; float al=aW.z;
  if(aW.w>.5){ vec4 cp=uVP*vec4(aA,1.); vec3 sp=cp.xyz/cp.w*.5+.5; if(sp.x<0.||sp.y<0.||sp.x>1.||sp.y>1.){ off(); return; } ivec2 q=ivec2(sp.xy*vec2(textureSize(uC,0))); if(lz(sp.z)>lz(texelFetch(uD,q,0).r)+.12){ off(); return; } vec4 S=texelFetch(uC,q,0); if(S.r<.05){ off(); return; } C=mix(C,vec3(.95,.1,.14),smoothstep(.12,.6,S.g))*min(1.2,pow(S.r,1.3)*1.5); }
  seg(aA,aB,aW.x*uPx); vK=2.; vC=vec4(C*al,al); }`;
  const FS = COMMON + `
precision highp sampler2D; uniform sampler2D uD; uniform vec4 uLin; uniform vec2 uVpx,uOff; uniform float uBias; in vec2 vQ; in vec4 vC; flat in float vK; flat in vec2 vS; out vec4 o;
float lz(float d){ return uLin.x>.5?(uLin.y*uLin.z/(uLin.z-d*(uLin.z-uLin.y))):d*uLin.w; }
void main(){ vec2 uv=(gl_FragCoord.xy+uOff)/uVpx; ivec2 sz=textureSize(uD,0); if(lz(gl_FragCoord.z)>lz(texelFetch(uD,clamp(ivec2(uv*vec2(sz)),ivec2(0),sz-1),0).r)+uBias) discard;
  float a; float y=vQ.y*vS.y,x=(vQ.x-.5)*vS.x;
  if(vK>7.5){ float n=max(3.,floor(vS.y*.5/(4.2*max(1.,vS.x/2.4)))),k=(vQ.x-.48)/.52,yy=abs(vQ.y),q=yy-.55; if(k>0.) q=min(q,abs(yy-fract(k*n)*vS.x*(1.-.65*k))*.8-.5); a=1.-smoothstep(-.3,.6,q); } // başak: sap ve iki yana açılan taneler
  else if(vK>6.5){ float w=vS.x*(1.-.8*vQ.x*vQ.x); a=1.-smoothstep(w-.35,w+.55,abs(vQ.y)); o=vC*(a*(1.+.26*clamp(vQ.y/(w+.6),-1.,1.)*min(1.,w*.8))); o.a=a; if(a<.06) discard; return; } // bıçak: bir yüzü aydınlık, bir yüzü gölgede
  else if(vK>3.5){ vec2 c=vQ*vS.x; float R=vS.x-1.,k=length(c),e=max(.55,R*.2),q; if(vK<4.5) q=max(min(abs(c.x),min(abs(c.x*.5+c.y*.866),abs(c.x*.5-c.y*.866)))-e,k-R); else if(vK<5.5) q=abs(k-R*.68)-e; else q=max(min(abs(c.x),abs(c.y))-e,k-R); a=1.-smoothstep(-.35,.55,q); } // çiçek: yıldız, halka, artı
  else if(vK<.5){ float H=vS.y-1.,k=x/(vS.x*.5); a=1.-smoothstep(.5,1.25,abs(y+H*.55-k*k*H*1.1)); } else if(vK<1.5){ a=1.-smoothstep(.3,1.,abs(abs(y)-vS.y*.42)); } else { float w=vS.y-.7; if(vK>2.5) w*=1.-.75*vQ.x; a=1.-smoothstep(w-.35,w+.55,abs(y)); }
  if(a<.06) discard; o=vC*a; }`;

  // ── kökler: yüzeye eşit dağılan, sırayla sıklaşan noktalar ──
  s.init = meshes => {
    P.s = prog(VS_S, FS); P.g = prog(VS_G, FS); P.l = prog(VS_L, FS);
    meshes.forEach((faces, mi) => {
      const T = []; let A = 0; for (const f of faces) for (let k = 1; k < f.length - 1; k++) { const a = f[0], b = f[k], c = f[k + 1], n = vcross(vsub(b, a), vsub(c, a)), ar = vlen(n) / 2; if (ar < 1e-6) continue; A += ar; T.push({ a, b, c, n: vnorm(n), t: vnorm(vsub(b, a)), A }); }
      const d = new Float32Array(NR * 9), g = 1.2207440846; let j = 0; for (let i = 0; i < NR; i++) { let u0 = (.5 + i / g) % 1, u = (.5 + i / (g * g)) % 1, v = (.5 + i / (g * g * g)) % 1; const q = u0 * A; j = 0; while (j < T.length - 1 && T[j].A < q) j++; const t = T[j]; if (u + v > 1) { u = 1 - u; v = 1 - v; } const p = vadd(t.a, vadd(vmul(vsub(t.b, t.a), u), vmul(vsub(t.c, t.a), v))); d.set([...p, ...t.n, ...t.t], i * 9); }
      const vb = gl.createBuffer(), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 36, k * 12); gl.vertexAttribDivisor(k, 1); } roots[mi] = { va, A, d };
    });
    lineBuf = gl.createBuffer(); lineVao = gl.createVertexArray(); gl.bindVertexArray(lineVao); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(l, 1); });
    grassBuf = gl.createBuffer(); grassVao = gl.createVertexArray(); gl.bindVertexArray(grassVao); gl.bindBuffer(gl.ARRAY_BUFFER, grassBuf); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null);
  };
  // dünya kurulunca çimen bıçaklarını ek
  const leaf = new Map(); s.setLeaf = (i, on) => { const a = leaf.get(i); if (!a) return; const z = new Float32Array(a.d); if (!on) for (let k = 1; k < z.length; k += 5) z[k] = -900; gl.bindBuffer(gl.ARRAY_BUFFER, grassBuf); gl.bufferSubData(gl.ARRAY_BUFFER, a.o * 20, z); };
  const gur = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = smooth(x - i), g = smooth(z - j); return lerp(lerp(hash2(i, j), hash2(i + 1, j), f), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), f), g); };
  let ot = {}, agac = [];
  // çimen ayarı: 0 seyrek, 1 orta, 2 gür. Azalan bıçaklar ekran kartına hiç gitmez, kalanlar biraz kalınlaşır ki zemin çıplak durmasın
  const SIK = [.3, .55, 1], KAL = [1.5, 1.2, 1], BOGUM = [3, 3, 6]; s.sik = 2; s.yogun = v => { if (v === s.sik || !SIK[v]) return; s.sik = v; if (ot.n) suz(); };
  const suz = () => { // arabellekte yer hep gür hâline göre ayrılır; ağaç yaprakları yerinden oynamaz
    let F = ot.F, L = ot.P, n = ot.n; if (s.sik < 2) { const A = new Uint32Array(ot.F.buffer), B = new Uint32Array(A.length), k = SIK[s.sik]; n = 0; L = ot.P.map(c => { const q = { ...c, s: n }; for (let i = c.s; i < c.s + c.n; i++) if (ot.F[i * 5 + 3] % 1 * 97.3 % 1 < k) { B.set(A.subarray(i * 5, i * 5 + 5), n * 5); n++; } q.n = n - q.s; return q; }); F = B.subarray(0, n * 5); }
    gl.bindBuffer(gl.ARRAY_BUFFER, grassBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F); chunks = [...L, ...agac]; s.bicak = n;
  };
  s.setGrass = (w, list) => {
    const CH = 10, cim = (x, z) => { const i = w.I(x, z); return w.T[i] === 15 && w.H[i] > VOID && !w.S[i]; }, map = new Map(); let iz = w.items.length, o = 0;
    for (let z = 0; z < WN; z++) for (let x = 0; x < WN; x++) if (cim(x, z)) { const k = Math.floor(x / CH) + Math.floor(z / CH) * 100; if (!map.has(k)) map.set(k, []); map.get(k).push([x, z, w.H[w.I(x, z)]]); iz = Math.imul(iz ^ x + z * WN, 16777619) + Math.round(w.H[w.I(x, z)] * 20) | 0; }
    if (ot.iz !== iz) { const out = [], ek = [], P = []; for (const [k, L] of map) { // aynı dünya yeniden yüklenince baştan hesaplanmaz
      const B = [], c = { s: o, n: 0, x: (k % 100 + .5) * CH, z: (Math.floor(k / 100) + .5) * CH }, it = w.items.filter(i => Math.abs(i.x - c.x) < CH && Math.abs(i.z - c.z) < CH);
      for (const [x, z, y] of L) {
        let n = 0; const r = () => hash2(x * 7919 + n * 31, z * 6151 + n++ * 17), kn = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => cim(x + a, z + b) && Math.abs(w.H[w.I(x + a, z + b)] - y) < .3);
        // boy: geniş tarlalar ve küçük öbekler; yol kenarında ve yerdeki eşyanın çevresinde kısalır
        const boy = (X, Z) => { let e = 1; if (!kn[0]) e = Math.min(e, X - x); if (!kn[1]) e = Math.min(e, x + 1 - X); if (!kn[2]) e = Math.min(e, Z - z); if (!kn[3]) e = Math.min(e, z + 1 - Z); let h = (.24 + .56 * smooth((gur(X * .34, Z * .34) * .62 + gur(X * 1.15 + 40, Z * 1.15) * .38 - .24) / .5)) * (.5 + .5 * smooth(e / .8)); for (const i of it) h *= lerp(.16, 1, smooth((hyp(i.x - X, i.z - Z) - .4) / .9)); return h; }, acik = (X, Z) => it.every(i => hyp(i.x - X, i.z - Z) > 1.5);
        const ekle = (X, Z, tur, h, an, eg, renk, f = r()) => B.push([clamp(X, x + .02, x + .98), y, clamp(Z, z + .02, z + .98), tur + f * .998 + .001, h, an, eg, renk]);
        for (let q = 0; q < 6; q++) { // öbek: ortadan dışa yelpaze gibi açılır
          const X = x + r(), Z = z + r(), h = boy(X, Z), ton = r(), m = 5 + Math.floor(r() * 5); for (let i = 0; i < m; i++) { const a = r() * TAU, u = Math.sqrt(r()), hh = h * (.62 + .5 * r()); ekle(X + Math.sin(a) * u * .11, Z + Math.cos(a) * u * .11, 0, hh, a + (r() - .5) * 1.2, .1 + .5 * u * r() + .12 * r(), sat(ton * .55 + r() * .45)); }
          if (h > .42 && gur(X * .5 + 90, Z * .5) > .56 && r() < .3 && acik(X, Z)) for (let i = 0; i < 2; i++) ekle(X + (r() - .5) * .14, Z + (r() - .5) * .14, 6, h * (1.12 + .3 * r()) + .1, r() * TAU, .05 + .22 * r(), ton);
          if (r() < .11 && acik(X, Z)) { const a = r() * TAU, e = .08 + .25 * r(), hh = h * (.85 + .3 * r()), f = r(); ekle(X, Z, 0, hh, a, e, .4, f * .7); ekle(X, Z, 4, hh, a, e, 0, f * .7); }
        }
        for (let q = 0; q < 18; q++) { const X = x + r(), Z = z + r(); ekle(X, Z, 0, boy(X, Z) * (.3 + .45 * r()), r() * TAU, .15 + .75 * r(), r()); }
      }
      B.sort((a, b) => a[0] + a[2] - b[0] - b[2]); // uzaktan yakına: öndeki bıçak arkadakini örter
      for (const b of B) { out.push(b[0], b[1], b[2], b[3], 0); ek.push(Math.round(sat(b[4] / 1.6) * 255) | (Math.round((b[5] / TAU % 1 + 1) % 1 * 255) << 8) | (Math.round(sat(b[6] / 1.2) * 255) << 16) | (Math.round(b[7] * 255) << 24)); } c.n = B.length; o += c.n; P.push(c);
    } const F = new Float32Array(out), U = new Uint32Array(F.buffer); ek.forEach((v, i) => { U[i * 5 + 4] = v; }); ot = { iz, F, n: o, P: P.sort((a, b) => a.x + a.z - b.x - b.z) }; }
    agac = []; o = ot.n; const yap = [];
    leaf.clear(); const by = new Map(); list.forEach((q, i) => { if (q.p[1] !== 16 || q.off) return; const k = Math.floor(q.m[3] / CH) + Math.floor(q.m[11] / CH) * 100; if (!by.has(k)) by.set(k, []); by.get(k).push(i); });
    for (const [k, L] of by) { const c = { s: o, n: 0, yap: 1, x: (k % 100 + .5) * CH, z: (Math.floor(k / 100) + .5) * CH }; for (const i of L) { const m = list[i].m, R = roots[list[i].mesh], sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]), sz = Math.hypot(m[2], m[6], m[10]), n = Math.min(900, Math.round(R.A * (sx * sy + sy * sz + sx * sz) / 3 * 62)), d = new Float32Array(n * 5); for (let j = 0; j < n; j++) { const p = M.pt(m, [R.d[j * 9], R.d[j * 9 + 1], R.d[j * 9 + 2]]); d.set([p[0], p[1], p[2], 2 + hash2(i * 7 + j, j * 3 + 5) * .998, 0], j * 5); } yap.push(d); leaf.set(i, { o, d }); c.n += n; o += n; } agac.push(c); }
    gl.bindBuffer(gl.ARRAY_BUFFER, grassBuf); gl.bufferData(gl.ARRAY_BUFFER, o * 20, gl.STATIC_DRAW); let j = ot.n; for (const d of yap) { gl.bufferSubData(gl.ARRAY_BUFFER, j * 20, d); j += d.length / 5; } suz();
  };
  s.yer = (u, d) => { gl.uniform4f(u.uDl, d[0], d[1], d[2], d[3]); gl.uniform4f(u.uDk, d[4], d[5], d[6], d[7]); gl.uniform3f(u.uDa, d[8], d[9], d[10]); gl.uniform3f(u.uDb, d[11], d[12], d[13]); };
  s.begin = () => { nP = 0; nL = 0; };
  // gövde parçası. fl: kılların yattığı yön
  s.part = (mesh, m, mat, tint, red, fl) => {
    const S = [Math.hypot(m[0], m[4], m[8]), Math.hypot(m[1], m[5], m[9]), Math.hypot(m[2], m[6], m[10])], k = S[0] > S[1] ? (S[0] > S[2] ? 0 : 2) : S[1] > S[2] ? 1 : 2, w = Math.max(S[(k + 1) % 3], S[(k + 2) % 3]);
    if (mat !== 17 && w < .15 && S[k] > w * 2.6) { const n = Math.max(1, Math.round(S[k] / .1)), t = tint || 0xb8c4d8, r = w > .075 ? 2 : 1, j = S[(k + 1) % 3] > S[(k + 2) % 3] ? (k + 1) % 3 : (k + 2) % 3, at = (f, q) => [0, 4, 8].map(o => m[o + 3] + m[o + k] * f + m[o + j] * q); for (let q = 0; q < r; q++) for (let i = 0; i < n; i++) { const sh = r > 1 && q ? .5 : 0, a = at((i + .06 + sh * .5) / n - .5, r > 1 ? q * .62 - .31 : 0), b = at(Math.min(1, (i + .86 + sh * .5) / n) - .5, r > 1 ? q * .62 - .31 : 0); s.line(...a, ...b, (r > 1 ? 1.7 : mat === 7 ? 2 : 1.5) * (s.wide || 1), t, 1, 1); } return; } const p = parts[nP] || (parts[nP] = {}); nP++; p.mesh = mesh; p.m = m; p.mat = mat; p.tint = tint; p.red = red; p.fl = fl; };
  s.line = (ax, ay, az, bx, by, bz, w, col, a = 1, lit = 0) => { if ((nL + 1) * 10 > lines.length) { const q = new Float32Array(lines.length * 2); q.set(lines); lines = q; } const o = nL++ * 10; lines[o] = ax; lines[o + 1] = ay; lines[o + 2] = az; lines[o + 3] = bx; lines[o + 4] = by; lines[o + 5] = bz; lines[o + 6] = w; lines[o + 7] = col; lines[o + 8] = a; lines[o + 9] = lit; };

  // malzeme: [sembol, göz eni, göz boyu, gölgede seyrelme]   semboller: 0 halka (örgü zırh), 1 çift çizgi (kemik), 2 dikey çizgi (kumaş), 3 kıl (post)
  const KIND = { 4: [2, .08, .15, .12], 6: [1, .105, .088, .1], 7: [0, .105, .086, .1], 8: [2, .07, .125, .12], 17: [3, 0, 0, .3] };
  s.draw = c => { // c: {vp, vpx, off, lin, tex, t, px, cam, push, tgt, ppu}
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.viewport(-c.off[0], -c.off[1], c.vpx[0], c.vpx[1]);
    const use = (p, bias) => { const u = p.u; gl.useProgram(p.p); gl.uniformMatrix4fv(u.uVP, false, c.vp); gl.uniform2f(u.uVpx, ...c.vpx); gl.uniform2f(u.uOff, ...c.off); gl.uniform4fv(u.uLin, c.lin); gl.uniform1f(u.uT, c.t); gl.uniform1f(u.uPx, c.px); gl.uniform1f(u.uBias, bias); s.yer(u, c.dl);[c.tex.c, c.tex.ti, c.tex.d].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(u.uC, 0); gl.uniform1i(u.uTi, 1); gl.uniform1i(u.uD, 2); return u; };
    let u = use(P.s, .2); gl.uniform3fv(u.uCam, c.cam); gl.uniform1f(u.uN, NR); const V = c.vp; s.roots = 0;
    s.wide = c.persp ? 2.4 : 1;
    for (let i = 0; i < nP; i++) {
      const p = parts[i], K = KIND[p.mat]; if (!K) continue; const m = p.m, x = m[3], y = m[7], z = m[11], w = V[3] * x + V[7] * y + V[11] * z + V[15]; if (w <= 0 || Math.abs(V[0] * x + V[4] * y + V[8] * z + V[12]) > w * 1.25 || Math.abs(V[1] * x + V[5] * y + V[9] * z + V[13]) > w * 1.35) continue;
      const sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]), sz = Math.hypot(m[2], m[6], m[10]), ppu = c.persp ? c.persp / w : c.ppu, f = Math.max(sx * sy, sy * sz, sx * sz), R = roots[p.mesh], u0 = c.px / ((K[1] || 1) * ppu), mn = K[0] === 3 ? 1 : clamp(1, (K[0] === 2 ? 3.6 : 5.8) * u0, Math.max((K[0] === 2 ? 3.6 : 5.8), K[0] === 2 ? 6 : 9) * u0), cw = K[1] * mn, rh = K[2] * mn, den = (K[0] === 3 ? 620 * clamp(ppu / 60, .5, 1.6) : 2.6 / (cw * rh)) * R.A; const cnt = Math.min(NR, Math.ceil(NR * Math.min(1, den * f / NR))); if (cnt < 1) continue;
      gl.uniform4f(u.uA, m[0], m[1], m[2], m[3]); gl.uniform4f(u.uB, m[4], m[5], m[6], m[7]); gl.uniform4f(u.uE, m[8], m[9], m[10], m[11]); gl.uniform1f(u.uDen, den / NR); gl.uniform1f(u.uKind, K[0]); gl.uniform2f(u.uGr, cw || 1, rh || 1); gl.uniform1f(u.uLen, .2 * clamp(Math.sqrt(f) * 1.5, .55, 1.7)); gl.uniform1f(u.uWid, K[0] < 2 ? rh * ppu * (K[0] ? .62 : .66) : c.px * (K[0] === 2 ? 1.25 : 1.1)); gl.uniform1f(u.uDark, K[3]); gl.uniform1f(u.uSeed, (i * 13.7) % 97); gl.uniform1f(u.uRed, p.red || 0); const t = p.tint || 0xb8c4d8; gl.uniform3f(u.uTint, (t >> 16) / 255, (t >> 8 & 255) / 255, (t & 255) / 255); const fl = p.fl || [0, -1, 0]; gl.uniform3f(u.uFlow, fl[0], fl[1], fl[2]);
      gl.bindVertexArray(R.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cnt); s.roots += cnt;
    }
    u = use(P.g, .1); const pu = new Float32Array(40); (c.push || []).slice(0, 10).forEach((p, i) => pu.set(p, i * 4)); gl.uniform4fv(u.uPush, pu); gl.bindVertexArray(grassVao); gl.bindBuffer(gl.ARRAY_BUFFER, grassBuf);
    // bıçağın boğum sayısı ekrandaki boyuna ve çimen ayarına göre
    const S = Math.min(BOGUM[s.sik], c.persp ? 5 : Math.max(3, Math.round(c.ppu / c.px / 13))); gl.uniform1f(u.uS, S); gl.uniform1f(u.uKal, KAL[s.sik]); let yap = 0;
    for (const k of chunks) { if (Math.abs(k.x - c.tgt[0]) > c.rad || Math.abs(k.z - c.tgt[2]) > c.rad) continue; if (k.yap && !yap) { yap = 1; gl.uniform1f(u.uBias, .3); } gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, k.s * 20); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 20, k.s * 20 + 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, k.yap ? 4 : S * 2 + 2, k.n); }
    if (nL) { use(P.l, .3); gl.bindVertexArray(lineVao); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferData(gl.ARRAY_BUFFER, lines.subarray(0, nL * 10), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nL); }
    gl.disable(gl.BLEND); gl.bindVertexArray(null); s.n = [nP, nL];
  };
  return s;
};
