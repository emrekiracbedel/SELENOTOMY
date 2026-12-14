// demirci: birkaç vuruş konuşur, sonra tutar ve yerden yere vurur. node test/demirci.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const depo={};const ctx=vm.createContext({console,Math,performance,localStorage:{getItem:k=>depo[k]??null,setItem:(k,v)=>{depo[k]=v;},removeItem:k=>{delete depo[k];}}});
const src=['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n');
vm.runInContext('const R={ok:false};'+src+';Object.assign(this,{G,AI,World,Usta,CLASSES,Save,dist,angTo,stand,Rig});',ctx);
const {G,World,CLASSES,Save,dist,angTo,stand}=ctx;let kotu=0;const ok=(c,m)=>{if(!c){kotu++;console.log('KÖTÜ ',m);}return c;};
const yeni=cls=>{const S=G.newSave(0,'t',cls,'yok');S.fresh=true;G.I={press:{},mag:0,dir:0,aim:null,aimD:0,block:false,sprint:false};G.load(S);G.foes.length=0;return G.npcs.find(n=>n.id==='osk');};
const soz=[];const asil=G.say;G.say=(e,t,o)=>{soz.push(t);asil(e,t,o);};
const koy=(e,m)=>{const p=G.pl;p.x=e.x+m*.8;p.z=e.z+m*.6;p.y=World.hAt(p.x,p.z);p.act=null;p.st=999;p.oz=99;};
const adim=(s,f)=>{for(let i=0;i<s*60;i++){G.step(1/60);f&&f();const p=G.pl;if(!Number.isFinite(p.x+p.z+p.y+p.hp+(p.hold?p.hold.reduce((a,b)=>a+b,0):0)))throw Error('NaN');}};
const vur=(e,k='light',s=1.2)=>{const p=G.pl;p.act=null;p.combo=0;p.oz=99;p.yaw=angTo(p,e);G.I.aim=p.yaw;G.I.press[k]=true;adim(s);};
for(const c of CLASSES){const e=yeni(c.id),p=G.pl;soz.length=0;koy(e,1.2);const hp0=p.hp;let n=0;while(n<12&&!e.mad){if(G.pl.act===null||true)vur(e);n++;if(e.mad)break;ok(p.hp===hp0&&e.hp===e.hpM,c.id+' sabırlıyken bir şey yaptı');const u=G.findUse();ok(u&&/Konuş/.test(u.txt),c.id+' konuşma kayboldu '+n);}
 const s1=soz.filter(t=>!/NEFES|YETER/.test(t));ok(n===5&&s1.length===4&&new Set(s1).size===4,c.id+' vuruş '+n+' '+s1.join('|'));let tutuldu=0,carp=0,yuk=0,son=p.hp,t=0;while(e.mad&&t<12){adim(1/60,()=>{if(p.hold){tutuldu+=1/60;yuk=Math.max(yuk,p.hold[7]-p.y);}if(p.hp<son-1){carp++;son=p.hp;}});t+=1/60;}
 ok(tutuldu>3&&carp===5&&yuk>1.2,c.id+' tutma '+tutuldu.toFixed(1)+' çarpma '+carp+' yükseklik '+yuk.toFixed(2));ok(G.state==='play'&&p.hp>0&&!p.act&&!p.hold,c.id+' sonra '+G.state+p.hp);ok(soz.includes('BİR DAHA BANA SAKIN DOKUNMA!'),c.id+' son söz yok');ok(dist(e,{x:e.hx,z:e.hz})<.01&&!e.angry&&e.wpModel==='bell',c.id+' yerine dönmedi');ok(stand(p.x,p.z,p.y,.3,false),c.id+' duvara atıldı');
 console.log(c.id.padEnd(7),'vuruş',n,'| tutma',tutuldu.toFixed(1)+'sn | yerden yere',carp,'| can %'+Math.round(p.hp/G.maxHp()*100),'| toplam',t.toFixed(1)+'sn | uzağa',dist(p,e).toFixed(1));}
// canı azken ilk dayak öldürmez
{const e=yeni('kahin');G.pl.hp=5;koy(e,1.2);for(let i=0;i<5;i++)vur(e);adim(8);ok(G.state==='play'&&G.pl.hp>0,'ilk dayak öldürdü');}
// uzaktan: ışık ve bıçak
{const e=yeni('kahin'),p=G.pl;koy(e,1.2);let n=0;let D=0;for(let r=9;r>4&&!D;r--)for(let i=0;i<24&&!D;i++){const x=e.x+Math.sin(i*.262)*r,z=e.z+Math.cos(i*.262)*r;if(World.hAt(x,z)<-99||World.solid(x,z)||!stand(x,z,World.hAt(x,z),.3,false)||!G.los({x,z,y:World.hAt(x,z)},e))continue;p.x=x;p.z=z;p.y=World.hAt(x,z);e.pat=0;vur(e);if(e.pat)D=r;}n=1;while(n<12&&!e.mad){vur(e);n++;}let t=0,h=0;while(e.mad&&t<14){adim(1/60,()=>{if(p.hold)h=1;});t+=1/60;}console.log('uzaktan',D.toFixed(1)+'m vuruş',n,'tuttu',h,t.toFixed(1)+'sn');ok(n===5&&h,'uzaktan gelmedi');
 // uyarıdan sonra tek dokunuş yeter; taklayla kaçılır
 p.hp=1e5;koy(e,1.3);soz.length=0;vur(e,'light',.5);ok(e.mad&&e.hp<e.hpM,'ikinci sefer '+e.mad+' '+e.hp);ok(soz.includes('SANA NE DEDİM BEN?')||e.act,'söz');let kac=0;for(let i=0;i<60*6&&!p.hold;i++){const a=e.act;if(a&&a.k==='kap'&&a.t>a.T-.12&&!(p.act&&p.act.type==='roll')){G.I.mag=1;G.I.dir=angTo(e,p);G.I.press.roll=true;p.st=99;kac++;}G.step(1/60);if(e.act&&e.act.k==='bos'&&kac)break;}ok(e.act&&e.act.k==='bos','takla kurtarmadı '+(e.act&&e.act.k));G.I.mag=0;adim(14);ok(!e.mad&&!p.act,'sakinleşmedi');}
// uyarıdan sonra öldürebilir; ölünce oyuncu bırakılır
{const e=yeni('surgun'),p=G.pl;G.S.talked.osk_dayak=1;p.hp=G.maxHp()*.4;koy(e,1.2);vur(e,'light',1);adim(9);ok(G.state==='dead'&&!p.hold&&G.dieLine==='Demirci seni uyarmıştı.','ölüm '+G.state+' '+G.dieLine);ok(soz.includes('UYARMIŞTIM.'),'ölüm sözü');ok(!e.mad,'ölümden sonra yerine dönmedi');}
// yine de kesilebilir, kafası konuşur; patlayan düşman onu kızdırmaz
{const e=yeni('cellat');G.S.talked.osk_dayak=1;e.hp=10;koy(e,1.2);vur(e);ok(!G.npcs.includes(e)&&G.heads.some(h=>h.id==='osk'),'kesilemiyor');const e2=yeni('cellat');for(let i=0;i<9;i++)G.hitFoe(e2,50,9,[0,1],{n:[0,1,0],p:[e2.x,1,e2.z]},{ranged:1,foe:1});adim(1);ok(!e2.mad&&!e2.pat,'düşman patlaması kızdırdı');
 for(let i=0;i<3;i++){koy(e2,1.2);vur(e2);}adim(31);koy(e2,1.2);vur(e2);ok(e2.pat===1,'sabrı dinlenmedi '+e2.pat);}
// kayıt
{const e=yeni('hic');koy(e,1.2);for(let i=0;i<5;i++)vur(e);adim(9);G.quietSave();G.load(Save.get(0));ok(G.S.talked.osk_dayak===1,'uyarı kayıtta yok');}
console.log(kotu?kotu+' sorun':'hepsi tamam');process.exit(kotu?1:0);
