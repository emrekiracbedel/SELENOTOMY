// kilitliyken her hareket düşmana bakarak mı yapılıyor? node test/kilit.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance,localStorage:{getItem(){return null},setItem(){}}});
const src=['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n');
vm.runInContext('const R={ok:false};'+src+';Object.assign(this,{G,AI,World,angTo,angDiff,dist,Rig,M});',ctx);const {G,World,angTo,angDiff,dist,Rig}=ctx;let kotu=0;
const kur=kilit=>{const S=G.newSave(0,'t','surgun','yok');S.fresh=true;G.load(S);G.foes.length=0;G.I={press:{},mag:0,dir:0,aim:null,aimD:0,block:false,sprint:false};const p=G.pl;p.x=120;p.z=104;p.y=5;p.safe=[120,104];const e=G.mkFoe('artik',120,99,{yaw:0});e.calm=1;e.hp=e.hpM=1e6;p.yaw=angTo(p,e);if(kilit)G.lock=e;return[p,e];};
const der=r=>Math.round(r*180/Math.PI);
const dene=(ad,kilit,ac,eylem,bekle=1)=>{const [p,e]=kur(kilit),a0=angTo(p,e);for(let i=0;i<3;i++)G.step(1/60);const x0=p.x,z0=p.z;G.I.mag=ac===null?0:1;G.I.dir=ac===null?0:a0+ac;eylem(G.I);let mx=0,lz=0;for(let i=0;i<60*bekle;i++){if(eylem.uc&&p.act===null&&i>3)break;G.step(1/60);mx=Math.max(mx,Math.abs(angDiff(p.yaw,angTo(p,e))));if(i===12)lz=p.lz;}
 const yon=Math.atan2(p.x-x0,p.z-z0),git=Math.hypot(p.x-x0,p.z-z0);const ok=kilit?mx<.35:true;if(!ok)kotu++;console.log((ok?'ok  ':'KÖTÜ'),ad.padEnd(28),'bakış sapması en çok',String(der(mx)).padStart(4)+'°','| gittiği yön',String(der(angDiff(a0,yon))).padStart(5)+'°','|',git.toFixed(1)+' m','| adım',(lz??0).toFixed(2),'| kilit',!!G.lock);};
const tak=I=>{I.press.roll=true;};tak.uc=1;const yuru=()=>{},kos=I=>{I.sprint=true;};const ic=I=>{G.pl.hp=50;I.press.heal=true;};
for(const [n,a] of [['ileri',0],['geri',Math.PI],['sağ',-Math.PI/2],['sol',Math.PI/2],['geri çapraz',2.4],['tuşsuz',null]])dene('kilitli takla '+n,1,a,tak);
dene('kilitli yürü geri',1,Math.PI,yuru);dene('kilitli yürü yan',1,Math.PI/2,yuru);dene('kilitli koş geri',1,Math.PI,kos);dene('kilitli şişe iç, yan',1,Math.PI/2,ic);
dene('kilitsiz takla geri',0,Math.PI,tak);dene('kilitsiz koş geri',0,Math.PI,kos);
console.log(kotu?kotu+' sorun':'hepsi düşmana bakıyor');process.exit(kotu?1:0);
