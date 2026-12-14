'use strict';
// ───────────── ASCII görüntüleyici ─────────────
// 1) sahne düşük çözünürlükte 3D çizilir  2) her karakter hücresi 2x3 alt bölgeye ayrılır,
//    şekli en çok benzeyen harf seçilir   3) harfler tam çözünürlükte basılır
const R = (() => {
  let SK, gl, cv, P = {}, buf = {}, tex = {}, fbo = {}, vao = {}, meshN = [], atlasN = 95;
  const r = { cols: 0, rows: 0, cw: 6, ch: 10, dpr: 1, ok: false, lights: [], cellCss: 6 };
  const SX = 4, SY = 6, STR = 18;

  const COMMON = `#version 300 es
precision highp float; precision highp int;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
// yeryüzü sahnesi: uDl merkez x, z, ön cephe yarıçapı, güç; uDk yaş, zemin y, tür, türe özel değer; uDa, uDb koyu ve açık renk
// tür: 0 mor dalga, 1 ay mührü, 2 kor çatlakları, 3 gölge ve kesikler, 4 fener hüzmesi, 5 toplanan ışık ve cam. döner: parlaklık, iniş çıkış, içeride mi
uniform vec4 uDl,uDk; uniform vec3 uDa,uDb;
float ciz(float x,float w){ return exp(-x*x/(w*w)); }
vec3 vor(vec2 p){ vec2 g=floor(p),f=fract(p),mr=vec2(0.),mg=vec2(0.); float md=9.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 o=vec2(float(i),float(j)),r=o+vec2(h21(g+o),h21(g+o+37.2))-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=o; } } md=9.; float k0=h21(g+mg+5.),ke=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 o=mg+vec2(float(i),float(j)),r=o+vec2(h21(g+o),h21(g+o+37.2))-f; if(dot(mr-r,mr-r)>1e-5){ float d=dot(.5*(mr+r),normalize(r-mr)); if(d<md){ md=d; ke=fract((k0+h21(g+o+5.))*7.31); } } } return vec3(md,k0,ke); }
vec3 muhur(float D,float a,float t){ float w=.085,q=max(max(ciz(D-1.45,w),ciz(D-1.66,w*.7)*.7),max(ciz(D-3.7,w),max(ciz(D-5.3,w),max(ciz(D-5.52,w*.7)*.7,ciz(D-8.2,w)*.8))));
  float r=a+t*.12; vec2 p=D*vec2(sin(r),cos(r)),s=vec2(p.x+p.y,p.x-p.y)*.7071; if(D<3.74) q=max(q,max(ciz(max(abs(p.x),abs(p.y))-2.616,w),ciz(max(abs(s.x),abs(s.y))-2.616,w)));
  float b=(D-3.7)/1.6; if(b>0.&&b<1.){ float u=(a-t*.09)/6.28318*22.,id=mod(floor(u),22.),x=fract(u)-.5,y=b-.5,h=h11(id+3.),h2=h11(id*1.7+9.),k=ciz(x,.085)*step(abs(y),.3); k=max(k,ciz(y-(h-.5)*.46,.07)*step(abs(x),.28)); if(h2>.35) k=max(k,ciz(x-y*(h2>.68?.8:-.8),.075)*step(abs(y),.28)); q=max(q,k); }
  if(D>5.52&&D<8.2){ float n=abs(fract((a+t*.05)/6.28318*16.)-.5)*.3927*D,tp=(8.2-D)/2.7; q=max(q,smoothstep(.17*tp+.03,0.,n)*.85); } return vec3(q*(.78+.22*sin(t*3.-D*1.7)),0.,0.); }
vec3 sahne(vec3 W){ vec2 v=W.xz-uDl.xy; float R=length(v),dy=abs(W.y-uDk.y),t=uDk.x,m=uDk.z,F=uDl.z,e=uDk.w,a=atan(v.x,v.y);
  if(m<1.5){ float D=R+dy*.7,ic=smoothstep(F+.1,F-.3,D),on=ciz(D-F,.55)*(1.-smoothstep(1.8,3.,t)); return vec3(max(muhur(D,a,t).x*ic,on*.9),.22*sin(D*1.4-t*2.2)*ic+on*.8,max(ic*(1.-smoothstep(4.5,9.5,D))*.55,on)); }
  if(m<2.5){ float D=R+dy*.5,ic=smoothstep(F+.2,F-.5,D)*(1.-smoothstep(7.5,13.,D)); vec2 wp=W.xz+W.y*vec2(.7,.45); wp+=(vec2(ns(wp*1.3),ns(wp*1.3+19.))-.5)*1.1+(vec2(ns(wp*4.7+7.),ns(wp*4.7+31.))-.5)*.34; vec3 o=vor(wp*.52); float ac=smoothstep(.02,.1,o.z-.06-D*.048),w=(.05*(1.-D/13.)+.008)*(.6+.8*ns(wp*2.1)),nb=ciz(D-e,.8),q=smoothstep(w*1.9,w*.5,o.x)*ac*(.62+.3*ns(W.xz*2.6-t*.9)+.5*nb)*(1.-.5*smoothstep(1.2,6.,t)); return vec3(q,(o.y-.5)*1.5-.5*exp(-o.x*7.),max(q,exp(-o.x*9.)*ac*(.34+.4*nb)+.04))*ic; }
  if(m<3.5){ float D=R+dy*.5+(ns(W.xz*1.1+t*.4)-.5)*1.9,ic=smoothstep(F,F-1.3,D),q=0.,s=0.; for(int i=0;i<12;i++){ float n=float(i),z=t-.7-n*.115; if(z<0.||z>1.7) continue; vec2 c=(vec2(h11(n*3.1+1.7),h11(n*5.3+2.9))-.5)*7.5; float an=h11(n*7.7+.3)*6.28318,L=1.5+1.4*h11(n*2.3+6.1); vec2 d=vec2(sin(an),cos(an)),g=v-c; float x=dot(g,d),y=dot(g,vec2(d.y,-d.x)),u=min(1.,z/.09)*2.*L-L,k=smoothstep(-L-.05,-L+.5,x)*smoothstep(u+.05,u-.1,x)*exp(-z*2.3); q=max(q,ciz(y,.05+.05*(1.-abs(x)/L))*k); s+=sign(y)*exp(-abs(y)*2.4)*k; } vec2 dv=v+vec2(sin(t*.5+R*.6),cos(t*.4+R*.5))*1.3; float du=smoothstep(.56,.8,ns(dv*.85+t*.22)*.7+ns(dv*2.3-t*.3)*.3)*.62*ic,kn=ciz(D-F+.45,.28)*(.55+.35*sin(a*9.+t*3.)); return vec3(max(q*1.2,max(du,kn)),s,max(ic*.94,q)); }
  if(m<4.5){ float D=R+dy*.12,ic=smoothstep(F,F-1.4,D),da=mod(e-a+3.14159,6.28318)-3.14159,db=mod(e-a,6.28318)-3.14159,c=ciz(da,.1)+.45*ciz(db,.07),iz=(da>0.?exp(-da*2.1):0.)+.4*(db>0.?exp(-db*2.6):0.); float ds=ciz(R+dy-3.1-.2*step(.5,fract(a/6.28318*28.)),.07)+.7*ciz(R+dy-2.75,.05); return vec3(max(c*ic*.62,ds*min(1.,F/4.)*(.35+.65*min(1.,iz))),c*ic*.9,max(iz*.75+c*.6,ds*.5)*ic); }
  float D=R+dy*.55+(ns(W.xz*.9)-.5)*.6,z=t-e; if(z<0.){ float s=sin(D*2.4+t*5.6),g=smoothstep(0.,.7,t)*(1.-smoothstep(8.,12.5,D)),y=.6+.4*smoothstep(e-1.2,e,t); return vec3(pow(.5+.5*s,5.)*.8*y,-.8*s,.75)*g; }
  float ic=smoothstep(F+.1,F-.6,D),on=ciz(D-F,.6); vec3 o=vor((W.xz+W.y*vec2(.7,.45))*.95); float p=pow(.5+.5*sin(t*(1.5+3.5*o.y)+o.y*41.),7.); return vec3(max(on*1.1,(p*.75+smoothstep(.06,.01,o.x)*(.28+.6*exp(-z*1.3)))*ic),(o.y-.5)*.9*ic+on,max(on,ic*(.22+.5*p))); }
vec3 dalga(vec3 W){ if(uDl.w<=.002) return vec3(0.); if(uDk.z>.5) return sahne(W)*uDl.w*(1.-smoothstep(11.,15.,length(W.xz-uDl.xy))); float D=length(W.xz-uDl.xy)+abs(W.y-uDk.y)*.55+(ns(W.xz*.8+uDk.x*.25)-.5)*.8; float ic=smoothstep(uDl.z+.15,uDl.z-.6,D),on=exp(-pow((D-uDl.z)*1.5,2.)),s=sin(D*2.5-uDk.x*4.6),k=uDl.w*(1.-smoothstep(9.,15.,D)); return vec3(pow(.5+.5*s,4.)*.8*ic+on*1.15,clamp(s*ic+on,-1.,1.),max(ic,on))*k; }
`;
  const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in float aRed;
layout(location=3) in vec4 iA; layout(location=4) in vec4 iB; layout(location=5) in vec4 iC; layout(location=6) in vec4 iP; layout(location=7) in float iI; layout(location=8) in float iT;
uniform mat4 uVP; uniform float uMir,uWH;
out vec3 vW; out vec3 vN; out vec3 vL; out float vR; flat out vec4 vP; flat out float vI; flat out vec3 vT;
void main(){
  vec4 p=vec4(aPos,1.); vW=vec3(dot(iA,p),dot(iB,p),dot(iC,p));
  vec3 a=vec3(iA.x,iB.x,iC.x),b=vec3(iA.y,iB.y,iC.y),c=vec3(iA.z,iB.z,iC.z);
  vN=normalize(a*aNor.x/max(dot(a,a),1e-7)+b*aNor.y/max(dot(b,b),1e-7)+c*aNor.z/max(dot(c,c),1e-7));
  vL=aPos*vec3(length(a),length(b),length(c)); vR=aRed; vP=iP; vI=iI; vT=iT<.5?vec3(0.):vec3(floor(iT/65536.),floor(mod(iT,65536.)/256.),mod(iT,256.))/255.;
  vec3 q=vW; if(uMir>.5) q.y=2.*uWH-q.y; gl_Position=uVP*vec4(q,1.);
}`;
  const FS = COMMON + `
precision highp sampler2DShadow;
in vec3 vW; in vec3 vN; in vec3 vL; in float vR; flat in vec4 vP; flat in float vI; flat in vec3 vT;
uniform mat4 uSM; uniform sampler2DShadow uSh; uniform vec3 uMoon,uCam,uPl; uniform float uT,uCutR,uStatic,uAmb,uMoonI,uFar,uFocus,uMir,uWH,uRn;
uniform sampler2D uRC,uRT; uniform vec2 uPsc;
uniform vec4 uL[20]; uniform vec4 uLc[20]; uniform int uLn; uniform vec4 uPush[10]; uniform vec4 uRip[14];
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
const vec3 RT=vec3(.7071,0.,-.7071);
void main(){
  vec3 N=normalize(vN),W=vW; int m=int(vP.y+.5); float al=vP.x,em=vP.w,red=max(vP.z,vR); if(uMir>.5&&W.y<uWH+.03) discard;
  bool hay=vI>.435&&vI<.475; if(hay&&h21(floor(gl_FragCoord.xy*.5)+floor(uT*10.)*1.7)>(vI-.44)/.03) discard; // hayalet beden: kimliği yoğunluğunu taşır
  if(uCutR>0.&&uStatic>.5&&uMir<.5){ vec3 v=W-uPl; float t=dot(v,uCam); vec3 q=v-uCam*t; float d=length(q)+ns(W.xz*3.+W.y*2.)*.7; if(t>1.1&&W.y>uPl.y-.35&&d<uCutR) discard; }
  vec3 an=abs(N); vec2 uv=an.y>.6?W.xz:(an.x>an.z?W.zy:W.xy); float pat=1.,spec=0.; bool top=an.y>.6; vec3 C=vT; float cls=0.,va=8.; vec3 dv=vI<.05&&m!=10&&m!=12&&m!=13&&m!=18?dalga(W):vec3(0.); vec2 dg=normalize(W.xz-uDl.xy+.0001); if(dv.z>0.) uv+=(top?dg*.3:vec2(0.,.22))*dv.y;
  if((m==2||m==3||m==5||m==15)&&!top){ m=9; C=C*.75+vec3(.05,.07,.12); if(vP.y>14.5) C=vec3(.36,.33,.34); }
  if(m==1){ cls=2.; float row=floor(uv.y/.55); vec2 b=vec2(uv.x/1.15+mod(row,2.)*.5,uv.y/.55); vec2 f=fract(b); float h=h21(floor(b));
    pat=step(.06,f.x)*step(.13,f.y)*(.55+.6*h)*(.65+.5*ns(uv*8.)); if(h>.93)pat*=.2; if(top) pat=.5+.5*ns(uv*6.);
  } else if(m==2){ cls=5.; vec2 b=uv/1.5+vec2(mod(floor(uv.y/1.5),2.)*.5,0.); vec2 f=fract(b); float h=h21(floor(b)+3.),n=ns(uv*9.),g=fbm(uv*.35);
    pat=step(.045,f.x)*step(.045,f.y)*(.3+.42*h+.3*smoothstep(.55,.9,n))*(.3+.95*smoothstep(.34,.68,g)); if(h>.88)pat*=.25; float mo=smoothstep(.5,.66,fbm(uv*.5+9.)); C=mix(C,vec3(.2,.42,.3),mo*.65);
  } else if(m==3){ cls=5.; float n=ns(uv*8.),g=fbm(uv*.8); pat=.18+.75*smoothstep(.4,.8,n)*(.4+g);
  } else if(m==15){ cls=1.; float g=fbm(uv*.55),k=fbm(uv*.13+3.); C=mix(C*.72,C*1.25+vec3(.03,.04,0.),smoothstep(.3,.7,g)); C=mix(C,C.grb*vec3(1.05,.75,.6),smoothstep(.56,.72,k)*.55); pat=.62+.7*smoothstep(.25,.75,g);
    float ln=sin(W.x*.55+W.z*.35-uT*1.5)*.55+(ns(uv*.9+vec2(uT*.5,0.))-.5)*1.5+(h21(floor(uv*4.))-.5)*.9; float tr=0.;
    for(int i=0;i<10;i++){ vec2 d=W.xz-uPush[i].xy; float D=length(d); if(D<uPush[i].z){ float q=1.-D/uPush[i].z; ln=mix(ln,dot(d/max(D,.01),vec2(.7071,-.7071))*2.2,min(1.,q*2.)); tr=max(tr,smoothstep(.45,.9,q)); } }
    va=tr>.5?0.:clamp(floor((clamp(ln,-1.,1.)*.5+.5)*13.)+1.,1.,14.); pat*=1.-.35*tr;
  } else if(m==4){ cls=6.; float k=an.x>an.z?W.z:W.x; pat=.5+.6*ns(vec2(k*9.,W.y*1.6+W.x+W.z));
  } else if(m==5){ cls=3.; vec2 sl=vec2(0.); float rg=0.,hit=0.; vec2 gd=vec2(0.);
    for(int i=0;i<14;i++){ float T=uT-uRip[i].z; if(T<0.||T>3.2||uRip[i].w<=0.) continue; vec2 d=W.xz-uRip[i].xy; float D=length(d),r=T*1.55+.15; float w=exp(-pow((D-r)*5.5,2.))*(1.-T/3.2)*uRip[i].w; if(w>hit){hit=w;gd=d/max(D,.01);} sl+=d/max(D,.01)*w; }
    float wv=sin(uv.x*1.9+uv.y*.6+uT*.8+ns(uv*.7)*5.)*.5+sin(uv.y*2.6-uT*.6)*.35; vec2 q=gl_FragCoord.xy*uPsc+vec2(dot(sl,vec2(.7071,-.7071))*7.+wv*1.1,dot(sl,vec2(-.7071,-.7071))*4.); ivec2 rs=textureSize(uRC,0);
    vec4 rc=texelFetch(uRC,clamp(ivec2(q),ivec2(0),rs-1),0),rt=texelFetch(uRT,clamp(ivec2(q),ivec2(0),rs-1),0); bool ok=abs(W.y-uWH)<.12&&uRn>.5;
    float l=.05+.11*smoothstep(.72,.98,ns(vec2(uv.x*1.2+uv.y*1.2,(uv.x-uv.y)*3.4+uT*.25))); C=vec3(.2,.3,.52); if(ok&&rc.r>.04){ l=max(l,rc.r*.8); C=mix(C,rt.rgb,.8)*vec3(.82,.92,1.12); cls=floor(rt.a*255./16.); va=mod(rt.a*255.,16.); red=rc.g*.9; em=rc.a*.6; }
    if(hit>.3){ l=max(l,hit*.85); C=vec3(.72,.82,.95); cls=10.; vec2 sg=vec2(dot(gd,vec2(.7071,-.7071)),dot(gd,vec2(-.7071,-.7071))*.66); float a=atan(sg.y,sg.x)+1.5708; va=floor(mod(a/3.14159*4.+.5,4.)); red=0.; }
    l*=1.-smoothstep(uFar*.5,uFar,length(W.xz-uPl.xz))*.8; if(dv.z>0.){ float q=min(dv.x,1.); C=mix(C,mix(uDa,uDb,.65),min(1.,dv.z*.5+q*.9)); if(uDk.z>2.5&&uDk.z<3.5) l*=1.-.8*dv.z; else l+=dv.z*.04; l+=q*.5; em=max(em,q*.35); } l*=1.-uFocus; o0=vec4(clamp(l,0.,1.),red,0.,em); o1=vec4(N*.5+.5,0.); o2=vec4(C,(cls*16.+va)/255.); return;
  } else if(m==6){ cls=7.; float n=ns(vec2((vL.x+vL.z)*12.,vL.y*2.5)); pat=.55+.7*n*n;
  } else if(m==7){ cls=7.; vec3 H=normalize(uMoon+uCam); spec=pow(max(dot(N,H),0.),14.)*1.1+pow(1.-max(dot(N,uCam),0.),3.)*.35; pat=.62;
  } else if(m==8||m==17){ cls=7.; pat=.7+.35*ns(vL.xy*9.+vL.z*8.); spec=pow(1.-max(dot(N,uCam),0.),2.5)*.4;
  } else if(m==9){ cls=2.; float n=fbm(vec2(uv.x*.9,uv.y*1.8)),s=ns(uv*7.); pat=.28+smoothstep(.38,.7,n)*.8*(.4+s); if(top)pat*=.9;
  } else if(m==10){ cls=8.; float n=fbm(vec2((W.x+W.z)*3.,W.y*3.-uT*2.2)); em*=.45+n*1.2;
  } else if(m==11){ cls=2.; if(top){ pat=.3+.5*smoothstep(.5,.9,ns(uv*5.)); } else { vec2 b=vec2(uv.x/1.25,uv.y/1.6),f=fract(b),i=floor(b); float h=h21(i+floor(W.x/7.)*13.+floor(W.z/7.)*29.);
      float win=step(.28,f.x)*step(f.x,.74)*step(.26,f.y)*step(f.y,.8); pat=mix(.45+.5*ns(uv*6.)+.25*step(.12,fract(uv.y/.4)),.04,win); if(win>.5&&h>.86){ em=.8*(.75+.25*sin(uT*3.+h*90.)); C=vec3(1.,.72,.36); cls=8.; } }
  } else if(m==12){ cls=9.; float n=fbm(vec2((W.x+W.z)*1.6,W.y*1.2-uT*.7)),k=smoothstep(.34,.6,n); if(h21(floor(gl_FragCoord.xy*vec2(.25,.1667))+floor(uT*7.))>k*.5+.03) discard; em=.08+n*.42;
  } else if(m==13){ cls=9.; if(h21(floor(gl_FragCoord.xy*vec2(.25,.1667))+floor(uT*9.))>.6) discard;
  } else if(m==18){ cls=7.; if(h21(floor(gl_FragCoord.xy*.5)+floor(uT*10.)*1.7)>al) discard; float fr=1.-max(dot(N,uCam),0.); pat=.35; if(vI>.03){ pat=.04; vec2 tg=abs(fract(vec2((vL.x+vL.z)/.62+.5*mod(floor(vL.y/.3),2.),vL.y/.3))-.5); float dz2=max(smoothstep(.36,.5,tg.y),smoothstep(.43,.5,tg.x)); em*=.56+.7*dz2+.34*h21(vec2(floor((vL.x+vL.z)/.62+.5*mod(floor(vL.y/.3),2.)),floor(vL.y/.3)))+(N.y>.5?.35:0.)+.14*sin(W.y*3.-uT*4.); em=max(em,0.); } else em*=.95+.6*fr*fr+.16*sin(W.y*5.-uT*6.); al=1.;
  } else if(m==14){ cls=5.; if(ns(W.xz*7.+vL.x)>.62) discard; pat=.9;
  } else if(m==16){ cls=4.; float n=ns(vL.xz*5.+vL.y*4.),g=ns(W.xz*1.1+uT*.25); pat=.45+.75*n; C*=.8+.5*g; if(n<.2&&uMir<.5&&vI<.1) discard;
  }
  vec4 sp=uSM*vec4(W+N*.06,1.); vec3 sc=sp.xyz/sp.w*.5+.5; float sh=1.; if(sc.x>0.&&sc.x<1.&&sc.y>0.&&sc.y<1.){ sc.z-=.0012; sh=texture(uSh,sc); }
  float nl=max(dot(N,uMoon),0.); float ma=uAmb*(.6+.4*N.y)+uMoonI*nl*sh, li=ma; vec3 lc=vec3(.80,.92,1.18)*ma;
  for(int i=0;i<uLn;i++){ vec3 d=uL[i].xyz-W; float D=dot(d,d); if(D>=uL[i].w*uL[i].w) continue; D=sqrt(D); float a=1.-D/uL[i].w; a*=a; float q=(.35+.65*max(dot(N,d/max(D,.01)),0.))*a*uLc[i].x; li+=q; lc+=q*uLc[i].yzw; }
  float fd=length(W.xz-uPl.xz); float far=1.-smoothstep(uFar*.45,uFar,fd)*.85; float dp=smoothstep(-9.,-1.,W.y-uPl.y);
  if(vI>.1) li=li*.62+.1+.8*pow(max(0.,dot(N,normalize(vec3(-.15,.7,.7)))),2.); else if(m==1||m==11||m==6||m==4) li*=top?.9:1.2; else if(m==9) li*=.8; else if(m==16) li*=.85;
  float l=(al*pat*li+spec*(li*.55+.05)*al); l=1.-exp(-l*1.75); if(red>.01) l=max(l,red*.55*(.4+li)); l=max(l,em)*mix(1.,far*dp,1.-min(em,.6));
  if(hay){ float fr=1.-max(dot(N,uCam),0.); l=max(l*.45,em*min(1.,al*1.25)*(.62+.3*N.y+.95*fr*fr)); em*=.6; } if(m==18&&vI>.03) em*=.16;
  float keep=vI>.9||abs(vI-.3)<.04?1.:(red>.3?.8:0.); l*=mix(1.,keep,uFocus); C*=mix(vec3(1.),lc/max(li*.0+dot(lc,vec3(.333)),.02),.85);
  if(dv.z>0.){ float q=min(dv.x,1.); float tr=uDk.z,ka=.72,kb=.035,lm=1.+dv.y*.5; if(tr>2.5&&tr<3.5){ ka=0.; kb=0.; lm=1.-.9*dv.z; } else if(tr>3.5&&tr<4.5){ ka=.95; kb=.09; lm=1.+3.4*dv.z; }
    C=mix(C,mix(uDa,uDb,q*q),min(1.,dv.z*ka+q*(tr>.5?1.:.6))); l=l*lm+q*q*(.1+.42*min(pat,1.2)+(tr>.5?.2:0.))+dv.z*kb; em=max(em,q*q*.4);
    if(tr>1.5&&tr<3.5){ if(q>.35&&red<.1){ cls=8.; } } else if(tr<3.5||tr>4.5) if(top&&red<.1&&q>.3+.62*h21(floor(gl_FragCoord.xy*vec2(.25,.1667))+7.)){ cls=10.; vec2 sg=vec2(dot(dg,vec2(.7071,-.7071)),dot(dg,vec2(-.7071,-.7071))*.66); va=floor(mod((atan(sg.y,sg.x)+1.5708)/3.14159*4.+.5,4.)); } }
  o0=vec4(clamp(l,0.,1.),clamp(red,0.,1.),vI,clamp(em,0.,1.)); o1=vec4(N*.5+.5,(cls==1.||cls==4.||m==18)?0.:clamp((al*.55+.12)*far*dp*(uAmb*1.6+li*.85),0.,1.)*mix(1.,keep,uFocus)); o2=vec4(clamp(C,0.,1.),(cls*16.+va)/255.);
}`;
  const VSQ = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.9999,1.); }`;
  const SKY = COMMON + `
uniform vec2 uRes; uniform float uT,uMode,uSplit,uCloud,uMoonR; uniform vec2 uPan,uMoonP; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
void main(){
  vec2 a=gl_FragCoord.xy; vec2 uv=a/uRes; float asp=uRes.x/uRes.y*.92; float l=0.,red=0.,em=0.; vec3 C=vec3(.45,.5,.8);
  if(uMode<.5){ // boşluk: aşağıda sürüklenen toz
    for(int k=0;k<3;k++){ float f=1.+float(k)*.7; vec2 q=(a+uPan*(.35+.2*float(k)))/(9.*f)+vec2(uT*.35*f,uT*.16*float(k)); vec2 i=floor(q); float h=h21(i+float(k)*77.); vec2 c=fract(q)-vec2(h21(i+3.1),h21(i+8.7)); if(h>.962) l=max(l,smoothstep(.16,.05,length(c))*(.65-.15*float(k))*(.6+.4*sin(uT*2.+h*99.))); }
    vec2 q=(a+uPan*.5)*.008; float n=fbm(q+vec2(uT*.03,0.)); l=max(l,smoothstep(.56,.85,n)*.16*step(.5,h21(floor(a*.5))));
  } else {
    vec2 p=vec2((uv.x-.5)*asp,uv.y-.5); vec2 g=floor(a/2.); float h=h21(g); float st=step(.9965,h)*(.35+.65*h21(g+5.))*(.6+.4*sin(uT*1.6+h*9e3)); l=st*step(.28,uv.y);
    vec2 d=p-uMoonP; vec2 n=normalize(vec2(.82,.57)); float s=dot(d,n); float side=s>0.?1.:-1.; vec2 md=d-n*side*uSplit-vec2(n.y,-n.x)*side*uSplit*.55; float ms=dot(md,n);
    float r=length(md); if(r<uMoonR&&ms*side>0.){ vec2 c=md/uMoonR; float z=sqrt(max(0.,1.-dot(c,c))); float cr=fbm(c*3.2+4.); float cr2=ns(c*9.); C=vec3(.86,.91,1.); l=clamp((.62+.38*z)*(1.12-smoothstep(.42,.62,cr)*.62)-cr2*.16,0.,1.); em=1.; if(abs(ms)<uMoonR*.02){l=1.;red=.5;} }
    else { float glow=uMoonR*.55/max(r,.001); l=max(l,step(h21(a),pow(glow,2.6)*.16)*.7); if(uSplit>.004&&abs(s)<uSplit*.8&&length(d)<uMoonR*1.25){ float k=h21(floor(a*.7)+floor(uT*3.)); if(k>.9){l=.8;red=1.;} } }
    float cl=fbm(vec2(p.x*1.6+uT*.012,p.y*5.5)+2.); float cm=smoothstep(.5,.74,cl)*uCloud; float rim=smoothstep(.5,.56,cl)-smoothstep(.58,.7,cl); if(cm>.12){ C=mix(C,vec3(.42,.46,.72),min(1.,cm*1.5)); l=mix(l,rim*.42*step(.45,h21(a+1.)),min(1.,cm*1.5)); em*=1.-cm; red*=1.-cm; }
  }
  o0=vec4(l,red,0.,em*.5); o1=vec4(.5,.5,.5,0.); o2=vec4(C,(em>.2?32.:80.)/255.);
}`;
  // hücre → harf
  const CELL = COMMON + `
precision highp sampler2D; uniform sampler2D uC,uN,uD,uTi,uGv,uRa; uniform vec4 uLin; uniform float uEdge,uT,uGl; uniform ivec2 uSz,uBase;
layout(location=0) out vec4 o; layout(location=1) out vec4 oc;
float dz(ivec2 q){ float d=texelFetch(uD,clamp(q,ivec2(0),uSz-1),0).r; return uLin.x>.5?(uLin.y*uLin.z/(uLin.z-d*(uLin.z-uLin.y))):d*uLin.w; }
int g(int c){ return c-32; }
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy),b=c*ivec2(${SX},${SY}); float s[6]; float red=0.,rw=0.,em=0.,mx=0.,id=0.,eg=0.,bs=-1.; vec3 tc=vec3(0.); float ka=0.;
  for(int y=0;y<3;y++)for(int x=0;x<2;x++){ float ac=0.;
    for(int j=0;j<2;j++)for(int i=0;i<2;i++){ ivec2 q=b+ivec2(x*2+i,y*2+j); vec4 C=texelFetch(uC,q,0); if(C.b>.4) continue; vec4 N=texelFetch(uN,q,0),T=texelFetch(uTi,q,0); float l=C.r;
      float d=dz(q); ivec2 q1=min(q+ivec2(1,0),uSz-1),q2=min(q+ivec2(0,1),uSz-1),q3=max(q-ivec2(1,0),ivec2(0)),q4=max(q-ivec2(0,1),ivec2(0));
      float d1=dz(q1),d2=dz(q2),d3=dz(q3),d4=dz(q4); float th=uLin.x>.5?.03*d+.1:.34;
      float e=max(max(d1-d,d2-d),max(d3-d,d4-d)); float ed=smoothstep(th,th*2.2,e);
      vec3 n=N.rgb*2.-1.; float nd=min(dot(n,texelFetch(uN,q1,0).rgb*2.-1.),dot(n,texelFetch(uN,q2,0).rgb*2.-1.)); float en=smoothstep(.75,.3,nd)*step(e,th);
      float el=max(ed,en*.6)*N.a*uEdge; l=max(l,el); eg+=step(.2,el);
      if(C.b>.1) l=max(l,ed*.95*C.b);
      else { float nb=.0*max(max(texelFetch(uC,min(q+ivec2(3,0),uSz-1),0).b,texelFetch(uC,max(q-ivec2(3,0),ivec2(0)),0).b),max(texelFetch(uC,min(q+ivec2(0,3),uSz-1),0).b,texelFetch(uC,max(q-ivec2(0,3),ivec2(0)),0).b)); if(nb>.1) l*=.08; }
      ac+=l; red+=C.g*l; rw+=l; tc+=T.rgb*l; em=max(em,C.a); id=max(id,C.b); float sc=l+C.b*2.; if(sc>bs){bs=sc;ka=T.a;} }
    ac*=.25; s[y*2+x]=ac; mx=max(mx,ac); }
  if(mx<.03){ o=vec4(0.); oc=vec4(0.); return; }
  vec3 col=tc/max(rw,.001); int k=int(ka*255.+.5),cl=k/16,va=k-cl*16; float av=rw/24.; vec2 wc=vec2(c+uBase); float h=h21(wc),h2=h21(wc.yx+17.); int gi=0; float br=clamp(.22+mx*1.,0.,1.);
  bool shape=cl==7||cl==0||(cl==2||cl==6||cl==5)&&eg>3.5;
  if(shape){
    for(int i=0;i<6;i++) s[i]=pow(s[i]/mx,1.35)*mx; vec3 A=vec3(s[0],s[1],s[2]),B=vec3(s[3],s[4],s[5]); float best=1e9;
    for(int q=1;q<95;q++){ vec3 p=A-texelFetch(uGv,ivec2(q,0),0).rgb,r=B-texelFetch(uGv,ivec2(q,1),0).rgb; float e=dot(p,p)+dot(r,r)+h21(vec2(float(q),h*97.))*.1; if(e<best){best=e;gi=q;} }
    if(id>.1) br=clamp(.34+mx*.8,0.,1.);
  } else if(cl==1){ // çimen: yatışa göre harf
    if(h<=.988){ o=vec4(0.); oc=vec4(clamp(col,0.,1.),av*.8); return; }
    if(va==0) gi=g(h2<.4?95:h2<.7?44:46); else { float ln=(float(va)-1.)/13.*2.-1.+(h2-.5)*.5; gi=ln<-.38?g(92):ln>.38?g(47):h2<.6?g(124):h2<.8?g(108):g(33); }
    br=clamp(.1+av*1.25*(.5+.75*h2),0.,1.); if(h>.988){ float f=h21(wc+3.); gi=g(f<.4?42:f<.75?111:43); col=f<.6?vec3(.95,.97,1.):vec3(.98,.86,.5); br=clamp(.35+av*1.4,0.,1.); }
  } else if(cl==3){ if(h<.55&&av<.12){ o=vec4(0.); oc=vec4(0.); return; } gi=g(h2<.6?45:h2<.85?95:126); br=clamp(av*2.2,.12,1.);
  } else if(cl==10){ gi=va==0?g(45):va==1?g(47):va==2?g(124):g(92); br=clamp(.2+av*1.3,0.,1.);
  } else { int ix=int(clamp(floor(pow(av,.8)*11.+(h-.5)*2.6),0.,9.)); gi=int(texelFetch(uRa,ivec2(ix,cl),0).r*255.+.5); br=clamp(.16+av*1.25+(h2-.5)*.12,0.,1.); }
  if(cl==4&&h<.62) gi=0; br=pow(br,1.3);
  if(uGl>0.){ float q=h21(vec2(c)+floor(uT*14.)); if(q<uGl) gi=int(h21(vec2(c.yx)+floor(uT*20.))*94.)+1; }
  float rr=rw>0.?red/rw:0.; col=mix(col,vec3(.93,.1,.13),smoothstep(.12,.6,rr)); o=vec4(float(gi)/255.,br,em,rr); oc=vec4(clamp(col,0.,1.),av);
}`;
  // harf resmi bilerek textureLod ile okunur. Ölçüldü (NVIDIA, ANGLE D3D11): texelFetch burada ilk saniyelerde doğru,
  // sonra çoğu karede sıfır döndürüyor ve harfler siliniyor. Muhtemelen sürücünün sonradan yaptığı derleme. Ölçen: test/glyph.js
  const OUT = COMMON + `
precision highp sampler2D; uniform sampler2D uCell,uCol,uAtlas,uSc,uSt,uStk; uniform vec2 uPx,uCs,uOff; uniform ivec2 uCi; uniform float uT,uVig,uFade,uHurt,uCut,uCutA,uFlash,uDrop,uMono,uBri; out vec4 o;
const vec3 BG=vec3(.012,.016,.034),RED=vec3(.92,.08,.11);
void main(){
  vec2 p=gl_FragCoord.xy;
  if(uCut>0.){ vec2 c=uPx*.5,n=vec2(cos(uCutA),sin(uCutA)); float s=dot(p-c,n); float side=s>0.?1.:-1.; float k=uCut*uPx.y; float edge=abs(s)-k*.22; if(edge<0.){ float e=smoothstep(-3.,0.,edge); o=vec4(RED*e*.9,1.); return; } p-=n*side*k*.22+vec2(n.y,-n.x)*side*k*.5; }
  p+=uOff; ivec2 ip=ivec2(floor(p)),ci=ip/uCi,px=ip-ci*uCi; ivec2 sz=textureSize(uCell,0);
  if(uDrop>0.){ float h=h11(float(ci.x)*1.7); int k=int(uDrop*(8.+h*70.)*uDrop); ci.y+=k; p.y+=float(k)*uCs.y; }
  if(p.x<0.||p.y<0.||ci.x>=sz.x||ci.y>=sz.y){ o=vec4(BG*uFade,1.); return; }
  vec4 c=texelFetch(uCell,ci,0),q=texelFetch(uCol,ci,0); int gi=int(c.r*255.+.5); float cov=textureLod(uAtlas,(vec2(float(gi*uCi.x+px.x),float(uCi.y-1-px.y))+.5)/vec2(textureSize(uAtlas,0)),0.).r;
  vec3 ink=q.rgb; if(uMono>.5) ink=mix(vec3(.93,.89,.74),RED*1.1,smoothstep(.15,.6,c.a)); float lv=floor(c.g*10.+.5)/10.;
  vec3 fill=texelFetch(uCol,ci,0).rgb*q.a; vec3 col=ink*(cov*lv*1.22)+(uMono>.5?vec3(0.):fill*.1);
  ivec2 sq=ivec2(p/uCs*vec2(4.,6.)); vec4 S=texelFetch(uSc,sq,0); float bd=0.; if(S.b>.4){ bd=1.; vec3 T=texelFetch(uSt,sq,0).rgb; float l=S.r; T=mix(T,vec3(.93,.1,.13),smoothstep(.12,.6,S.g)); vec2 wv=fract(p/vec2(3.,4.)/max(1.,uCs.x/6.)); float pt=.55+.75*step(.34,wv.y)*step(.2,wv.x);
    col=T*(l*l*.2*pt+.012)+T*smoothstep(.35,.9,S.a)*(.75+.5*l); cov=.3; if(uMono>.5) col=mix(vec3(.93,.89,.74),RED*1.1,smoothstep(.15,.6,S.g))*dot(col,vec3(.4)); }
  ivec2 kp=ivec2(p-uOff); if(kp.x>=0&&kp.y>=0&&kp.x<int(uPx.x)&&kp.y<int(uPx.y)){ vec4 K=texelFetch(uStk,kp,0); if(uMono>.5) K.rgb=mix(vec3(.93,.89,.74),RED*1.1,smoothstep(.1,.4,K.r-max(K.g,K.b)))*max(K.r,max(K.g,K.b)); col=col*(1.-K.a)+K.rgb*1.12; cov=max(cov,K.a*.6); }
  vec3 gw=vec3(0.); for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ ivec2 k=clamp(ci+ivec2(x,y),ivec2(0),sz-1); float w=exp(-float(x*x+y*y)*.35); gw+=texelFetch(uCol,k,0).rgb*texelFetch(uCell,k,0).b*w; } col+=min(gw*.05,vec3(.22));
  col=col*uBri+BG; vec2 v=gl_FragCoord.xy/uPx-.5; col*=clamp(1.-dot(v,v)*uVig,0.,1.);
  col+=RED*uHurt*smoothstep(.12,.5,dot(v,v))*.8*(cov+.1); col=mix(col,vec3(.93,.95,1.)*(cov*.6+.4),uFlash); o=vec4(col*uFade,1.);
}`;
  const SHF = `#version 300 es
precision highp float; flat in vec4 vP; flat in float vI; in vec3 vW; void main(){ if(vI>.435&&vI<.475||vP.y>11.5&&vP.y<14.5||vP.y>17.5) discard; }`;

  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  function attribs(instBuf, off) {
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    const s = STR * 4;
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, s, off + i * 16); gl.vertexAttribDivisor(3 + i, 1); }
    for (const i of [7, 8]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 1, gl.FLOAT, false, s, off + 64 + (i - 7) * 4); gl.vertexAttribDivisor(i, 1); }
  }
  r.init = canvas => {
    cv = canvas; gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return false;
    P.scene = prog(VS, FS); P.shadow = prog(VS, SHF); P.sky = prog(VSQ, SKY); P.cell = prog(VSQ, CELL); P.out = prog(VSQ, OUT); SK = makeStrokes(gl, prog, COMMON); SK.init(MESH); r.sk = SK; mk('dum', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1, 1);
    MESH.forEach((faces, i) => {
      const d = [];
      for (const f of faces) { const n = vnorm(vcross(vsub(f[1], f[0]), vsub(f[2], f[0]))); for (let k = 1; k < f.length - 1; k++) for (const v of [f[0], f[k], f[k + 1]]) d.push(...v, ...n, 0); }
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
      meshN[i] = d.length / 7;
      for (const k of ['st', 'dy']) {
        const v = vao[k + i] = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24);
        buf[k + i] = gl.createBuffer(); attribs(buf[k + i], 0);
      }
    });
    for (const k of ['sleep', 'awake']) {
      buf[k] = gl.createBuffer(); const v = vao[k] = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, buf[k]);
      const A = [[0, 3, 0], [1, 3, 12], [2, 1, 24], [6, 4, 28], [7, 1, 44], [8, 1, 48]];
      for (const [l, n, o] of A) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 52, o); }
    }
    vao.none = gl.createVertexArray(); gl.bindVertexArray(null);
    tex.sh = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex.sh); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1536, 1536, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    fbo.sh = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.sh); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex.sh, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    r.ok = true; return true;
  };
  const mk = (name, ifmt, fmt, type, w, h) => {
    if (tex[name]) gl.deleteTexture(tex[name]);
    const t = tex[name] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null);
    for (const a of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, a, gl.NEAREST);
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE);
    return t;
  };
  // veri dokusu: her seferinde yeni doku, sabit depolama
  const load = (k, w, h, px) => { if (tex[k]) gl.deleteTexture(tex[k]); const t = tex[k] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); for (const a of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, a, gl.NEAREST); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE); };
  const rgba = one => { const o = new Uint8Array(one.length * 4); for (let i = 0; i < one.length; i++) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = one[i]; o[i * 4 + 3] = 255; } return o; };
  r.resize = (cellCss) => {
    r.cellCss = cellCss; r.dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round(cv.clientWidth * r.dpr)), h = Math.max(200, Math.round(cv.clientHeight * r.dpr));
    cv.width = w; cv.height = h;
    const cw = r.cw = Math.max(4, Math.round(cellCss * r.dpr)), ch = r.ch = Math.max(7, Math.round(cw * 1.66));
    r.cols = Math.ceil(w / cw) + 2; r.rows = Math.ceil(h / ch) + 2;
    const sw = r.cols * SX, sh = r.rows * SY;
    mk('c', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sw, sh); mk('n', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sw, sh); mk('ti', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sw, sh); mk('d', gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, sw, sh);
    const hw = sw >> 1, hh = sh >> 1; mk('rc', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, hw, hh); mk('rn', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, hw, hh); mk('rt', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, hw, hh); mk('rd', gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, hw, hh);
    const att = (f, L, d) => { fbo[f] = fbo[f] || gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[f]); L.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex[t], 0)); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex[d], 0); gl.drawBuffers(L.map((t, i) => gl.COLOR_ATTACHMENT0 + i)); }; att('s', ['c', 'n', 'ti'], 'd'); att('r', ['rc', 'rn', 'rt'], 'rd');
    mk('stk', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, w, h); att('k', ['stk']); mk('cell', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, r.cols, r.rows); mk('col', gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, r.cols, r.rows); att('c', ['cell', 'col']);
    // harf atlası + her harfin 2x3 yoğunluk vektörü
    const a = document.createElement('canvas'); a.width = cw * 95; a.height = ch; const g = a.getContext('2d', { willReadFrequently: true });
    g.font = '100px Consolas,"Cascadia Mono",Menlo,"DejaVu Sans Mono",monospace'; const ratio = g.measureText('M').width / 100; const fs = cw / ratio;
    g.fillStyle = '#000'; g.fillRect(0, 0, a.width, ch); g.fillStyle = '#fff'; g.font = `${cw < 8 ? '700 ' : ''}${fs}px Consolas,"Cascadia Mono",Menlo,"DejaVu Sans Mono",monospace`; g.textBaseline = 'middle'; g.textAlign = 'center';
    for (let i = 0; i < 95; i++) { g.save(); g.beginPath(); g.rect(i * cw, 0, cw, ch); g.clip(); g.fillText(String.fromCharCode(32 + i), (i + .5) * cw, ch * .5 + fs * .03); g.restore(); }
    const im = g.getImageData(0, 0, a.width, ch).data, v = new Float32Array(95 * 6); let mx = 0;
    for (let i = 0; i < 95; i++) for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) {
      const x0 = Math.floor(x * cw / 2), x1 = Math.ceil((x + 1) * cw / 2), y1 = Math.ceil(ch - y * ch / 3), y0 = Math.floor(ch - (y + 1) * ch / 3); let s = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { s += im[(yy * a.width + i * cw + xx) * 4]; n++; }
      const k = s / n / 255; v[i * 6 + y * 2 + x] = k; mx = Math.max(mx, k);
    }
    for (let i = 0; i < v.length; i++) v[i] = v[i] / mx * 1.06;
    const gv = new Uint8Array(95 * 2 * 4); for (let i = 0; i < 95; i++) for (let k = 0; k < 6; k++) gv[((k / 3 | 0) * 95 + i) * 4 + k % 3] = Math.min(255, v[i * 6 + k] * 240);
    load('gv', 95, 2, gv);
    const den = i => { let t = 0; for (let k = 0; k < 6; k++) t += v[i * 6 + k]; return t; }, RAMP = ['.:+x#@', '', '.:;+=xoXz%$&#@8B', '', '.:co6&98%0@', ".,:'-~=+*x", '.:!|lIH#', '', '.*+x%#@', '.:?~!S$%', '', '', '', '', '', ''], ra = new Uint8Array(160);
    RAMP.forEach((t, c) => { const g2 = [...t].map(q => q.charCodeAt(0) - 32).sort((a, b) => den(a) - den(b)); if (g2.length) for (let i = 0; i < 10; i++) ra[c * 10 + i] = g2[Math.min(g2.length - 1, Math.round(i / 9 * (g2.length - 1)))]; });
    load('ra', 10, 16, rgba(ra));
    const one = new Uint8Array(a.width * ch); for (let i = 0; i < one.length; i++) one[i] = Math.min(255, im[i * 4] * 1.25);
    load('atlas', a.width, ch, rgba(one));
  };
  // ── sabit dünya: parçalara (chunk) göre sıralı ──
  const CH = 16; let st = [], loc = [];
  r.setStatic = list => { SK.setGrass(World, list);
    loc = new Array(list.length); st = MESH.map(() => ({ data: null, chunks: new Map() }));
    const by = MESH.map(() => []); list.forEach((o, i) => by[o.mesh].push(i));
    by.forEach((ids, mi) => {
      const key = i => Math.floor(list[i].m[3] / CH) + Math.floor(list[i].m[11] / CH) * 1000;
      ids.sort((a, b) => key(a) - key(b)); const d = new Float32Array(ids.length * STR);
      ids.forEach((i, k) => { const o = list[i]; if (!o.off) d.set(o.m, k * STR); d.set(o.p, k * STR + 12); d[k * STR + 16] = 0; d[k * STR + 17] = o.p[4] || 0; loc[i] = [mi, k]; const c = key(i), e = st[mi].chunks.get(c); if (e) e.n++; else st[mi].chunks.set(c, { s: k, n: 1, x: (Math.floor(o.m[3] / CH) + .5) * CH, z: (Math.floor(o.m[11] / CH) + .5) * CH }); });
      st[mi].data = d; gl.bindBuffer(gl.ARRAY_BUFFER, buf['st' + mi]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    });
  };
  r.hide = i => { SK.setLeaf(i, false); const l = loc[i]; if (!l) return; const z = new Float32Array(12); gl.bindBuffer(gl.ARRAY_BUFFER, buf['st' + l[0]]); gl.bufferSubData(gl.ARRAY_BUFFER, l[1] * STR * 4, z); };
  r.show = (i, o) => { SK.setLeaf(i, true); const l = loc[i]; if (!l) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf['st' + l[0]]); gl.bufferSubData(gl.ARRAY_BUFFER, l[1] * STR * 4, new Float32Array(o.m)); };
  // ── hareketli parçalar ──
  const dyn = MESH.map(() => ({ a: new Float32Array(4096 * STR), n: 0 }));
  r.line = (...a) => SK.line(...a); r.begin = () => { SK.begin(); for (const d of dyn) d.n = 0; tris.n = 0; r.lights.length = 0; };
  r.inst = (mesh, m, lum, mat, red, emis, id, tint, fl) => { if (id > .4 && emis < .5) SK.part(mesh, m, mat, tint, red, fl);
    const d = dyn[mesh]; if ((d.n + 1) * STR > d.a.length) { const b = new Float32Array(d.a.length * 2); b.set(d.a); d.a = b; }
    const o = d.n++ * STR, a = d.a; for (let i = 0; i < 12; i++) a[o + i] = m[i]; a[o + 12] = lum; a[o + 13] = mat; a[o + 14] = red; a[o + 15] = emis; a[o + 16] = id; a[o + 17] = tint || 0xb8c4d8;
  };
  let tris = { a: new Float32Array(13 * 3000), n: 0 };
  const growT = k => { if (tris.n + k > tris.a.length) { const b = new Float32Array(Math.max(tris.a.length * 2, tris.n + k)); b.set(tris.a.subarray(0, tris.n)); tris.a = b; } };
  r.quad = (a, b, c, d, lum, red, em, id, tint) => { growT(78); for (const v of [a, b, c, a, c, d]) { tris.a.set([v[0], v[1], v[2], 0, 1, 0, 0, lum, 0, red, em, id, tint || 0xdfe8f6], tris.n); tris.n += 13; } };
  r.raw = f => { growT(f.length); tris.a.set(f, tris.n); tris.n += f.length; };
  let sleepN = 0; r.setSleep = f => { gl.bindBuffer(gl.ARRAY_BUFFER, buf.sleep); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW); sleepN = f.length / 13; };

  const mat4 = { // sütun öncelikli
    mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + q] * b[c * 4 + k]; o[c * 4 + q] = s; } return o; },
    view(e, rt, up, bk) { return new Float32Array([rt[0], up[0], bk[0], 0, rt[1], up[1], bk[1], 0, rt[2], up[2], bk[2], 0, -vdot(rt, e), -vdot(up, e), -vdot(bk, e), 1]); },
    ortho(w, h, n, f) { return new Float32Array([2 / w, 0, 0, 0, 0, 2 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); },
    persp(fv, asp, n, f) { const t = 1 / Math.tan(fv / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]); }
  };
  const basis = (yaw, pitch) => { const bk = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], rt = [Math.cos(yaw), 0, -Math.sin(yaw)]; return { bk, rt, up: vcross(bk, rt) }; };
  r.project = p => { const v = r.vp; const x = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], y = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13], w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return [((x / w * .5 + .5) * r.cols * r.cw - r.off[0]) / r.dpr, (cv.height - ((y / w * .5 + .5) * r.rows * r.ch - r.off[1])) / r.dpr, w]; };

  function drawWorld(pr, cam, shadow) {
    const rad = cam.persp ? cam.far : (shadow ? 34 : cam.viewR + 14);
    gl.uniform1f(pr.u.uStatic, 1);
    st.forEach((s, mi) => {
      gl.bindVertexArray(vao['st' + mi]);
      let run = null; const go = () => { if (run) { attribs(buf['st' + mi], run.s * STR * 4); gl.drawArraysInstanced(gl.TRIANGLES, 0, meshN[mi], run.n); } };
      for (const c of s.chunks.values()) { if (Math.abs(c.x - cam.tgt[0]) > rad || Math.abs(c.z - cam.tgt[2]) > rad) continue; if (run && run.s + run.n === c.s) run.n += c.n; else { go(); run = { s: c.s, n: c.n }; } }
      go();
    });
    gl.uniform1f(pr.u.uStatic, 0);
    dyn.forEach((d, mi) => { if (!d.n) return; gl.bindVertexArray(vao['dy' + mi]); gl.drawArraysInstanced(gl.TRIANGLES, 0, meshN[mi], d.n); });
    gl.vertexAttrib4f(3, 1, 0, 0, 0); gl.vertexAttrib4f(4, 0, 1, 0, 0); gl.vertexAttrib4f(5, 0, 0, 1, 0);
    if (sleepN) { gl.bindVertexArray(vao.sleep); gl.drawArrays(gl.TRIANGLES, 0, sleepN); }
    if (tris.n) { gl.bindVertexArray(vao.awake); gl.drawArrays(gl.TRIANGLES, 0, tris.n / 13); }
  }
  // cam: {tgt,yaw,pitch,viewH | persp:{eye,fov}}   fx: görsel efektler
  r.frame = (cam, fx) => {
    if (gl.isContextLost()) return;
    const ub = (k, v) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf[k]); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STREAM_DRAW); };
    dyn.forEach((d, i) => d.n && ub('dy' + i, d.a.subarray(0, d.n * STR))); if (tris.n) ub('awake', tris.a.subarray(0, tris.n));
    const B = basis(cam.yaw, cam.pitch), W = r.cols * r.cw, Hh = r.rows * r.ch; let vp, lin; r.off = [r.cw, r.ch];
    if (cam.persp) {
      const e = cam.persp.eye; cam.far = cam.far || 160; vp = mat4.mul(mat4.persp(cam.persp.fov, W / Hh, .5, cam.far), mat4.view(e, B.rt, B.up, B.bk)); lin = [1, .5, cam.far, 1];
    } else {
      const uy = cam.viewH / (cv.height / r.ch), ux = uy / r.ch * r.cw, vw = ux * r.cols, vh = uy * r.rows; cam.viewR = Math.max(vw, vh / Math.sin(cam.pitch)) * .62; r.gor = [vw / 2, vh / 2];
      // ızgaradaki yer adım adım toplanır: yürürken dünyaya yapışık kalır, yakınlaşırken ekranın ortasına göre durur. Doğrudan cx / ux alınırsa zoom'da harfler dünyanın köşesine doğru kayar
      const cx = vdot(cam.tgt, B.rt), cy = vdot(cam.tgt, B.up), q = cam.izgara || (cam.izgara = { x: cx / ux, y: cy / uy, cx, cy }); q.x += (cx - q.cx) / ux; q.y += (cy - q.cy) / uy; q.cx = cx; q.cy = cy;
      const bx = Math.floor(q.x), by = Math.floor(q.y), sx = cx - (q.x - bx) * ux, sy = cy - (q.y - by) * uy; r.off = [r.cw + (q.x - bx) * r.cw, r.ch + (q.y - by) * r.ch].map(Math.round);
      const depth = vdot(cam.tgt, B.bk); const e = vadd(vadd(vmul(B.rt, sx), vmul(B.up, sy)), vmul(B.bk, depth + 60)); vp = mat4.mul(mat4.ortho(vw, vh, 1, 130), mat4.view(e, B.rt, B.up, B.bk)); lin = [0, 1, 130, 129]; r.pan = [bx * SX, by * SY]; r.base = [bx, by];
    }
    r.vp = vp; r.basis = B;
    // gölge
    const mo = vnorm(cam.moon || [.28, .8, .55]), sb = { bk: mo, rt: vnorm(vcross([0, 1, 0], mo)) }; sb.up = vcross(mo, sb.rt);
    const sr = cam.persp ? 60 : 46, tx = sr / 1536; const sc = [vdot(cam.tgt, sb.rt), vdot(cam.tgt, sb.up)].map(v => Math.round(v / tx) * tx); const se = vadd(vadd(vmul(sb.rt, sc[0]), vmul(sb.up, sc[1])), vmul(mo, vdot(cam.tgt, mo) + 50));
    const sm = mat4.mul(mat4.ortho(sr, sr, 1, 110), mat4.view(se, sb.rt, sb.up, mo));
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.sh); gl.viewport(0, 0, 1536, 1536); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.shadow.p); gl.uniformMatrix4fv(P.shadow.u.uVP, false, sm); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); drawWorld(P.shadow, cam, true); gl.disable(gl.POLYGON_OFFSET_FILL);
    // sahne (önce sudaki yansıma, sonra asıl görüntü)
    const c0 = cam.tgt, wy = fx.waterH ?? null, gor = l => { if (cam.persp) return true; const R0 = l[3] + 1, dx = l[0] - c0[0], dz = l[2] - c0[2], a = Math.abs(dx * B.rt[0] + dz * B.rt[2]), b = y => Math.abs(dx * B.up[0] + (y - c0[1]) * B.up[1] + dz * B.up[2]); return a < r.gor[0] + R0 && (b(l[1]) < r.gor[1] + R0 || wy !== null && b(2 * wy - l[1]) < r.gor[1] + R0); }, L = r.lights.filter(l => l[4] > 0 && (r.hep || gor(l)) && Math.abs(l[0] - c0[0]) < 40 && Math.abs(l[2] - c0[2]) < 40).sort((a, b) => hyp(a[0] - c0[0], a[2] - c0[2]) - hyp(b[0] - c0[0], b[2] - c0[2])).slice(0, 20), LA = new Float32Array(80), LC = new Float32Array(80);
    L.forEach((l, i) => { LA.set([l[0], l[1], l[2], l[3]], i * 4); const h = l[5] || 0xffb45e; LC.set([l[4], (h >> 16) / 150, (h >> 8 & 255) / 150, (h & 255) / 150], i * 4); });
    const dl = fx.dl || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], pu = new Float32Array(40), rp = new Float32Array(56); (fx.push || []).slice(0, 10).forEach((p, i) => pu.set(p, i * 4)); (fx.rip || []).slice(-14).forEach((p, i) => rp.set(p, i * 4)); const pl = fx.center || cam.tgt, mir = !cam.persp && fx.waterH !== undefined && fx.waterH !== null;
    const pass = (f, w, h, mr) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.useProgram(P.sky.p); let u = P.sky.u; gl.bindVertexArray(vao.none); gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uT, fx.t); gl.uniform1f(u.uMode, cam.persp || mr ? 1 : 0); gl.uniform1f(u.uSplit, fx.split ?? .03); gl.uniform1f(u.uCloud, mr ? .35 : fx.cloud ?? 1); gl.uniform1f(u.uMoonR, mr ? .15 : fx.moonR ?? .17);
      if (mr) gl.uniform2f(u.uMoonP, .2 - Math.sin(c0[0] * .05) * .06, -.13 + Math.sin(c0[2] * .05) * .05); else gl.uniform2f(u.uMoonP, ...(fx.moonP || [-.3, .22])); gl.uniform2f(u.uPan, ...(cam.persp ? [0, 0] : r.pan)); if (!fx.focus || fx.focus < .5) gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.useProgram(P.scene.p); u = P.scene.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uSM, false, sm); gl.uniform1f(u.uMir, mr ? 1 : 0); gl.uniform1f(u.uWH, mir ? fx.waterH : -999); gl.uniform1f(u.uRn, mir ? 1 : 0);
      [tex.sh, mr ? tex.dum : tex.rc, mr ? tex.dum : tex.rt].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(u.uSh, 0); gl.uniform1i(u.uRC, 1); gl.uniform1i(u.uRT, 2); gl.uniform2f(u.uPsc, .5, .5); gl.uniform4fv(u.uPush, pu); gl.uniform4fv(u.uRip, rp); SK.yer(u, dl);
      gl.uniform3fv(u.uMoon, mo); gl.uniform3fv(u.uCam, B.bk); gl.uniform3f(u.uPl, pl[0], pl[1], pl[2]); gl.uniform1f(u.uT, fx.t); gl.uniform1f(u.uCutR, cam.persp ? 0 : (fx.cutR ?? 2.4)); gl.uniform1f(u.uAmb, fx.amb ?? .3); gl.uniform1f(u.uMoonI, fx.moon ?? .8); gl.uniform1f(u.uFar, fx.far ?? 28); gl.uniform1f(u.uFocus, fx.focus || 0); gl.uniform4fv(u.uL, LA); gl.uniform4fv(u.uLc, LC); gl.uniform1i(u.uLn, L.length); drawWorld(P.scene, cam, false);
    };
    if (mir) pass(fbo.r, (r.cols * SX) >> 1, (r.rows * SY) >> 1, true); pass(fbo.s, r.cols * SX, r.rows * SY, false); let u;
    // harf seçimi
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(vao.none); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.c); gl.viewport(0, 0, r.cols, r.rows); gl.useProgram(P.cell.p); u = P.cell.u;
    ['c', 'n', 'd', 'ti', 'gv', 'ra'].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); }); gl.uniform1i(u.uC, 0); gl.uniform1i(u.uN, 1); gl.uniform1i(u.uD, 2); gl.uniform1i(u.uTi, 3); gl.uniform1i(u.uGv, 4); gl.uniform1i(u.uRa, 5); gl.uniform2i(u.uBase, ...(cam.persp ? [0, 0] : r.base)); gl.uniform4fv(u.uLin, lin); gl.uniform1f(u.uEdge, fx.edge ?? 2.3); gl.uniform1f(u.uT, fx.t); gl.uniform1f(u.uGl, fx.glitch || 0); gl.uniform2i(u.uSz, r.cols * SX, r.rows * SY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // yüzey sembolleri, çimen ve serbest çizgiler
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.k); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!fx.focus || fx.focus < .98 || true) SK.draw({ dl, vp, vpx: [W, Hh], off: r.off, lin, tex, t: fx.t, px: r.dpr * clamp(r.cellCss / 5, .9, 1.7), cam: B.bk, push: fx.push, tgt: cam.tgt, rad: cam.persp ? 34 : cam.viewR + 8, persp: cam.persp ? cv.height / (2 * Math.tan(cam.persp.fov / 2)) : 0, ppu: cam.persp ? 90 * r.dpr : cv.height / cam.viewH });
    // ekrana bas
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(P.out.p); u = P.out.u; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.cell); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.atlas); gl.uniform1i(u.uCell, 0); gl.uniform1i(u.uAtlas, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.col); gl.uniform1i(u.uCol, 2); [['uSc', 'c'], ['uSt', 'ti'], ['uStk', 'stk']].forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE3 + i); gl.bindTexture(gl.TEXTURE_2D, tex[t]); gl.uniform1i(u[k], 3 + i); });
    const sh = fx.shake || 0, ox = r.off[0] + Math.round(Math.sin(fx.t * 71) * sh * r.cw), oy = r.off[1] + Math.round(Math.cos(fx.t * 57) * sh * r.cw);
    gl.uniform2f(u.uPx, cv.width, cv.height); gl.uniform2f(u.uCs, r.cw, r.ch); gl.uniform2i(u.uCi, r.cw, r.ch); gl.uniform2f(u.uOff, ox, oy); gl.uniform1f(u.uT, fx.t);
    for (const [k, v] of [['uVig', fx.vig ?? 1.1], ['uFade', fx.fade ?? 1], ['uHurt', fx.hurt || 0], ['uCut', fx.cut || 0], ['uCutA', fx.cutA ?? 1], ['uFlash', fx.flash || 0], ['uDrop', fx.drop || 0], ['uBri', fx.bright ?? 1], ['uMono', fx.mono ? 1 : 0]]) gl.uniform1f(u[k], v);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  };
  return r;
})();
