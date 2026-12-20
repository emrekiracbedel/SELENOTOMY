// Rasathane: geçişler, ayna bulmacası, gözcü, yıldız sayan, kurmalı bekçi, Müneccim. node test/rasathane.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance,localStorage:{getItem(){return null},setItem(){},removeItem(){}}});
const src=['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n');
vm.runInContext('const R={ok:false};'+src+';Object.assign(this,{G,AI,World,Giz,FOES,GREAT,WEAPONS,cutProp,angDiff});',ctx);const {G,AI,World,Giz,FOES,GREAT,WEAPONS,cutProp,angDiff}=ctx;let kotu=0;const ok=(c,m)=>{if(!c){kotu++;console.log('KÖTÜ ',m);}};
const bos=()=>({press:{},mag:0,dir:0,aim:null,aimD:0,block:false,sprint:false});
const yeni=S=>{S=S||G.newSave(0,'t','surgun','yok');S.fresh=true;S.lv=Math.max(S.lv,30);G.I=bos();G.load(S);return S;},kopya=()=>JSON.parse(JSON.stringify(G.S));
const vur=(p,how='hafif')=>cutProp(p,{n:[0,1,0],p:[p.x,p.y+1,p.z]},[G.pl.x,G.pl.z],1,how),kapi=id=>World.gates.find(g=>g.id===id),arena=()=>World.arenas.find(a=>a.id==='muneccim');
const koy=(x,z)=>{const p=G.pl;p.x=x;p.z=z;p.y=World.hAt(x,z);p.safe=[x,z];p.act=null;p.vx=p.vz=p.kx=p.kz=0;G.lock=null;},adim=(n,f,I)=>{for(let i=0;i<n;i++){G.pl.hp=G.maxHp();G.I={...bos(),...(I?I(i):{})};G.step(1/60);if(f&&f(i))return i;}return -1;};
const odada=()=>{const a=arena();koy(a.cx+6,a.cz);G.startBoss('muneccim');adim(100);return G.boss;},yap=(e,k)=>{e.act=null;e.cd={};e.think=9;e.wait=9;AI.start(e,k);e.act.delay=0;return e.act;};

// ── geçişler ──
{yeni();ok(World.arenas[3].id==='son','son arena yerinden oynamış');ok(FOES.muneccim.drop.includes('ruh_muneccim')&&!GREAT.includes('ruh_muneccim'),'ilk kapı dördüncü ruhu da sayıyor');
 const ay=kapi('ay');koy(121,36);G.useGate(ay);ok(!ay.open,'Ay Kapısı ruhsuz açıldı');for(const k of GREAT)G.give(k,1,true);G.useGate(ay);ok(!ay.open,'Ay Kapısı üç eski ruhla açıldı');G.give('ruh_muneccim',1,true);G.useGate(ay);ok(ay.open&&G.S.gates.ay,'Ay Kapısı açılmadı');
 const k=kapi('yarik_ic');koy(114,57.5);G.useGate(k);ok(!k.open,'Kopuk Kapı ters taraftan açıldı');koy(110.5,57.5);G.useGate(k);ok(k.open,'Kopuk Kapı açılmadı');const r=kapi('rasat_ic');koy(r.x,r.z+1.5);G.useGate(r);ok(!r.open,'Rasathane Kapısı Kor tarafından açıldı');koy(r.x,r.z-1.5);G.useGate(r);ok(r.open,'Rasathane Kapısı açılmadı');const c=kapi('cark_ic');ok(c.cells.length===3,'Çarkhane Kapısı '+c.cells.length);koy(c.x,c.z-1.5);G.useGate(c);ok(!c.open,'Çarkhane Kapısı Kor tarafından açıldı');koy(c.x,c.z+1.5);G.useGate(c);ok(c.open,'Çarkhane Kapısı açılmadı');}
// boşluktan takla atıp kapının yanından geçilemez: kapı hücreleri yolun iki yanına taşar
{yeni();const N=World.N,gor=new Uint8Array(N*N),q=[World.I(119,58)];gor[q[0]]=1;while(q.length){const i=q.pop(),x=i%N,z=i/N|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b,j=World.I(X,Z);if(gor[j]||World.solid(X+.5,Z+.5)||World.hAt(X+.5,Z+.5)<=-90||Math.abs(World.H[j]-World.H[i])>.62)continue;gor[j]=1;q.push(j);}}
 ok(gor[World.I(157,47)],'ilk adadan Rasathane\'ye yol yok');for(const [x,z,ad] of [[106,51,'batı adası'],[137,40,'Kopuk Ada'],[118,17,'son arena'],[162,18,'kubbe'],[181,24,'kubbe önü'],[195.6,3.1,'gizli oda']])ok(!gor[World.I(Math.floor(x),Math.floor(z))],'kapılar kapalıyken '+ad+' açık');}
for(const id of ['ay','yarik_ic']){yeni();const g=kapi(id);const yol=g.cells.filter(([x,z])=>World.hAt(x+.5,z+.5)>-90);ok(yol.length>=2&&yol.length<g.cells.length,id+' yolu '+yol.length);}
// gerçekten dene: kapalı kapının önünden ve yakındaki her kenardan koşup takla atan hiçbir sınıf öbür yana geçemez
for(const cls of ['surgun','cellat','haydut','nobet','kahin']){const S=G.newSave(0,'t',cls,'yok');S.fresh=true;S.lv=40;S.s.day=S.s.cev=30;G.I=bos();G.load(S);G.foes.length=0;const kacak=[];
 const dene=(ad,x,z,hedef,gecti)=>{const p=G.pl;if(World.hAt(x,z)<=-90||World.solid(x,z))return;for(let k=0;k<3;k++){koy(x,z);p.hp=G.maxHp();p.st=G.maxSt();p.gone=false;G.state='play';G.fell=false;G.dieT=0;const d=Math.atan2(hedef[0]-x,hedef[1]-z);let r=0;for(let i=0;i<110;i++){const q=p.y,kenar=World.hAt(p.x+Math.sin(d)*(.15+k*.25),p.z+Math.cos(d)*(.15+k*.25))<=-90;G.I={...bos(),mag:1,dir:d,sprint:true,press:{roll:kenar&&!r}};if(kenar)r=1;G.step(1/60);if(G.state!=='play')break;}G.state='play';if(gecti(p)&&World.hAt(p.x,p.z)>-90&&Math.abs(p.y-World.hAt(p.x,p.z))<.4&&!G.fell){kacak.push(ad+' '+[x,z]);return;}}};
 for(let x=112.6;x<119;x+=.7)for(const z of [56.6,57.6,58.4])for(const h of [[x,48],[x-3,48],[x+3,48],[108,53],[106,57],[106,60]])dene('kuzeye',x,z,h,p=>p.z<53||p.x<112);
 for(const z of [60.5,62.5,64.5])for(const h of [[110,58],[108,57],[110,z]])dene('çıkıntıdan',112.5,z,h,p=>p.x<112);
 for(let x=116;x<127;x+=1)for(const h of [[x,28],[113,30],[129,30]])dene('Ay Kapısı',x,35.6,h,p=>p.z<33.9);
 ok(!kacak.length,cls+' kapının yanından geçti: '+kacak.slice(0,4).join(' | '));}
// eski kayıt: Kopuk Ada'nın ateşi yanmışsa oradan dönüş yolu açıktır, son boss ölmüşse Ay Kapısı da
{const S=G.newSave(0,'t','surgun','yok');S.lit.yarik=1;S.kor='yarik';S.fresh=false;G.I=bos();G.load(S);ok(kapi('yarik_ic').open&&!kapi('ay').open,'eski kayıt kapana kısıldı');ok(World.hAt(G.pl.x,G.pl.z)>0,'eski kayıt boşlukta');S.stain={x:5.5,z:5.5,n:700};G.load(S);ok(S.stain&&S.stain.n===700&&World.hAt(S.stain.x,S.stain.z)>0&&Math.hypot(S.stain.x-137.5,S.stain.z-38.5)<4,'düşen ruh boşlukta kaldı');S.stain=null;S.dead.son=1;G.load(S);ok(kapi('ay').open,'bitmiş kayıtta Ay Kapısı kapalı');}
{const S=yeni();for(const k of [...GREAT,'ruh_muneccim'])G.give(k,1,true);S.dead.muneccim=1;S.gates.ay=1;G.ngPlus();ok(!G.has('ruh_muneccim')&&!kapi('ay').open&&!kapi('yarik_ic').open&&G.foes.some(e=>e.t==='muneccim'),'yeni oyun+ Rasathane\'yi sıfırlamadı');}

// Yarık'ın kenarının altındaki gizli çıkıntı ilk adanın dibinde durur, Kopuk Kapı'nın yolu ona değmez
{yeni();const c=World.chests.find(c=>c.id==='s_cikinti');ok(c&&c.p.x>111&&c.p.x<114.5,'çıkıntı yer değiştirmiş '+(c&&c.p.x));}
// gizli basamak yok: yan yana iki hücre ya yürünür ya da belli belirsiz değil, açıkça yüksek
{yeni();const N=World.N,y=(x,z)=>World.hAt(x+.5,z+.5)>-90&&!World.solid(x+.5,z+.5),L=[];for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++)if(y(x,z))for(const [a,b] of [[1,0],[0,1]])if(y(x+a,z+b)){const d=Math.abs(World.hAt(x+.5,z+.5)-World.hAt(x+a+.5,z+b+.5));if(d>.6&&d<.95)L.push([x,z]);}ok(!L.length,'gizli basamak '+L.join(' | '));}

// ── ayna bulmacası ──
const raf=(x,z)=>World.props.find(p=>p.kind==='raf'&&Math.hypot(p.x-x,p.z-z)<.1),cevir=(m,d)=>{let n=0;while(m.d!==d&&n++<9)vur(m);return n;};
{yeni();koy(212,20);G.foes.length=0;adim(5);const [A,B]=World.puz.goz.mir;ok(Giz.yol.yol.length===2&&!Giz.yol.gor,'başlangıçta ışık '+Giz.yol.yol.length);const d0=A.d;vur(A,'agir');vur(A);ok(A.d===d0,'ağır vuruş tersine çevirmedi');
 cevir(A,6);adim(120);ok(!kapi('m_goz').open,'ışık raftan geçti');const r=raf(199.4,16.5);ok(r,'yolda raf yok');vur(r);const n=adim(150,()=>kapi('m_goz').open);ok(n>30&&G.S.gates.m_goz,'mühür açılmadı '+n);ok(!G.S.gates.m_goz2,'öbür göz de açıldı');
 cevir(A,0);cevir(B,5);adim(90);ok(!G.S.gates.m_goz2,'gizli göz raftan gördü');vur(raf(203,12.9));adim(150,()=>G.S.gates.m_goz2);const s=World.secrets.find(s=>s.id==='m_goz2');ok(G.S.gates.m_goz2&&s.open,'gizli oda açılmadı');const c=World.chests.find(c=>c.id==='s_goz');ok(Giz.reach(c),'sandığa erişilmiyor');vur(c.p);ok(G.has('yuzuk_kutup'),'yüzük gelmedi');
 const S=kopya();yeni(S);ok(kapi('m_goz').open&&World.secrets.find(s=>s.id==='m_goz2').open,'kayıttan dönünce mühür kapandı');}

// ── gözcü: yandan yürüyen kurtulur, duran vurulur, taşın arkasına geçmez ──
const tekFoe=(t,x,z,px,pz)=>{yeni();G.foes.length=0;koy(px,pz);const e=G.mkFoe(t,x,z,{});e.mode='hunt';e.think=9;e.wait=9;return e;},hasar=(e,k,n,I)=>{let v=0;yap(e,k);adim(n,()=>{if(G.pl.hp<G.maxHp()-1)v++;return 0;},I);return v;};
{let e=tekFoe('gozcu',217,44,217,54);ok(hasar(e,'i',110)>0,'duran oyuncuyu ıskaladı');e=tekFoe('gozcu',217,44,217,54);ok(!hasar(e,'i',110,i=>({mag:1,dir:i<50?Math.PI/2:-Math.PI/2})),'yürüyen vuruldu');e=tekFoe('gozcu',214,47,214,54);ok(!hasar(e,'i',110),'ışın taştan geçti');}
// ── yıldız sayan: üç yıldız, üç çizgi ──
{const e=tekFoe('sayar',217,47,217,54);yap(e,'y');adim(55);ok(G.fx.filter(f=>f.k==='line').length===3&&G.fx.filter(f=>f.k==='yildiz').length===3,'burç '+G.fx.map(f=>f.k));}
// ── kurmalı bekçi: dört vuruştan sonra yayı boşalır, o an vurulursa kritik ──
{const e=tekFoe('cark',217,47,217,50);for(let i=0;i<4;i++){yap(e,'a');e.act.m={...e.act.m,combo:null};adim(90,()=>!e.act||e.act.type==='kur');ok(!!(e.act&&e.act.type==='kur')===(i===3),'yay '+i+' '+(e.act&&e.act.type));}const h=e.hp;G.hitFoe(e,50,5,[0,1],{n:[0,1,0],p:[e.x,e.y+1,e.z]});ok(h-e.hp>100,'kurulurken kritik değil '+(h-e.hp));
 // kutup yüzüğü
 const al=r=>{G.S.rings=r?['yuzuk_kutup']:[];e.hp=e.hpM;e.iv=0;e.act={type:'broken',t:0,T:2};const h=e.hp;G.hitFoe(e,50,5,[0,1],{n:[0,1,0],p:[e.x,e.y+1,e.z]});return h-e.hp;};let a=0,b=0;for(let i=0;i<20;i++){a+=al(0);b+=al(1);}ok(b/a>1.24&&b/a<1.36,'kutup yüzüğü x'+(b/a).toFixed(2));}

// ── Müneccim ──
// kehanet: aynı yöne koşan vurulur, dönen kurtulur
for(const don of [0,1]){yeni();const e=odada(),a=arena();let v=0;koy(a.cx+8,a.cz-7);e.x=a.cx-5;e.z=a.cz;yap(e,'h');G.foes=[e];let n=0,yon=0,g=0;const kac=e.act;adim(125,()=>{if(don&&(kac.hy||0)>g&&G.fx.some(f=>f.k==='hayal'&&f.t>.1&&f.t<.2)){g=kac.hy;yon=yon?0:Math.PI;}n=Math.max(n,G.fx.filter(f=>f.k==='hayal').length);e.x=a.cx-5;e.z=a.cz;if(G.pl.hp<G.maxHp()-1)v++;return 0;},()=>({mag:1,dir:yon}));ok(n>0,'hayal yok');ok(don?!v:v>0,'kehanet '+(don?'dönene vurdu':'düz koşanı ıskaladı'));}
// huzme: dönerken değer. Ona bakan ayna geri yollar, sarsılır, ayna bir süre çatlak kalır
{yeni();const e=odada(),a=arena();koy(a.cx+6,a.cz);let v=0;yap(e,'u');adim(300,()=>{if(G.pl.hp<G.maxHp()-1)v++;return !e.act||e.act.type!=='atk';});ok(v>0,'huzme hiç değmedi');ok(Math.hypot(e.x-a.cx,e.z-a.cz)<.6,'huzme ortadan çıkmadı');
 ok(Giz.aynalar().length===4,'arenada ayna yok');const p=Giz.aynalar()[1];koy(a.cx+1,a.cz+4);adim(80);vur(p);ok(p.don===1,'ayna dönmedi');yap(e,'u');const n=adim(300,()=>e.act&&e.act.type==='broken');ok(n>0,'ayna ışığı geri yollamadı');ok(!p.don&&p.yor>G.t,'ayna çatlamadı');vur(p);ok(!p.don,'çatlak ayna döndü');G.t+=20;vur(p);ok(p.don,'ayna iyileşmedi');}
// kilitliyken uzaktaki boss yerine dibindeki aynaya vurur
{yeni();const e=odada(),p=G.pl,b=Giz.aynalar()[0];koy(b.x-.9,b.z-.9);e.x=arena().cx-7;e.z=arena().cz-5;e.act={type:'stag',t:0,T:3};G.lock=e;adim(45,null,i=>({press:{light:i===0}}));ok(b.don===1,'kilitliyken aynaya vurmadı');}
// gezegenler döner, süresi dolunca gider. Takla ile geçilir
{yeni();const e=odada();yap(e,'g');adim(60);const f=G.fx.find(f=>f.k==='gezegen');ok(f&&G.gezegen(f).length===5,'gezegen yok');e.act={type:'stag',t:0,T:12};adim(460);ok(!G.fx.some(f=>f.k==='gezegen'),'gezegen gitmedi');}
// ikinci evre huzmeyle başlar. Ölünce ruh, asa ve batı çıkışı gelir
{yeni();const e=odada();e.hp=e.hpM*.5;let x=0;adim(420,()=>{if(e.act&&e.act.k==='u')x=1;return x;});ok(e.phase2&&x,'ikinci evre '+!!e.phase2+' huzme '+x);e.act=null;G.kill(e,{n:[0,1,0],p:[e.x,e.y+1,e.z]},[0,1]);ok(G.S.dead.muneccim&&G.has('ruh_muneccim')&&G.S.weps.rasat===0,'ödül gelmedi');ok(arena().gates.length===2&&arena().gates.every(g=>g.open),'sisler açılmadı');const S=kopya();yeni(S);ok(!G.foes.some(q=>q.t==='muneccim')&&arena().gates.every(g=>g.open),'kayıttan dönünce bozuldu');}
// rasat asası: ağır vuruş kilitli düşmanın üstüne yıldız düşürür, özü yetmezse düşürmez
for(const oz of [1,0]){const S=yeni();S.weps.rasat=0;S.wp='rasat';G.setWeapon();G.foes.length=0;koy(188,57);const e=G.mkFoe('nobetci',188,50,{});e.act={type:'stag',t:0,T:9};G.lock=e;G.pl.oz=oz?G.maxOz():0;const h=e.hp;let d=0;adim(100,()=>{e.act={type:'stag',t:0,T:9};if(G.fx.some(f=>f.k==='dusen'))d=1;return 0;},i=>({press:{heavy:i===0}}));ok(oz?d&&e.hp<h-20:!d&&e.hp===h,'yıldız öz '+oz+' düştü '+d+' hasar '+(h-e.hp));ok(G.pl.look.wk==='rasat','asa görünüşü');}
// uzun süre rastgele dövüş: hiçbir şey NaN olmaz, boss arenadan çıkmaz
{yeni();const e=odada(),a=arena();e.hp=e.hpM*.54;let kac=0,k=new Set();for(let i=0;i<60*70;i++){G.pl.hp=G.maxHp();e.hp=Math.max(e.hp,e.hpM*.3);G.I={...bos(),mag:1,dir:i*.013,press:{roll:i%97===0}};if(Math.hypot(G.pl.x-a.cx,G.pl.z-a.cz)>a.r-2)koy(a.cx+3,a.cz+3);G.lock=e;G.step(1/60);if(e.act&&e.act.k)k.add(e.act.k);if(Math.hypot(e.x-a.cx,e.z-a.cz)>a.r+.5)kac++;if(!Number.isFinite(e.x+e.z+e.yaw+e.hp+G.pl.x)){ok(0,'NaN');break;}}ok(!kac,'boss arenadan çıktı '+kac);ok(['u','g','h','y'].every(q=>k.has(q))&&k.size>=6,'saldırı çeşidi '+[...k]);}
console.log(kotu?kotu+' sorun':'rasathane tamam');process.exit(kotu?1:0);
