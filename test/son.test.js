// Son iplik: boss'u biçen kombonun devamı ipliği kesmez, iki saniye sonra kesilir, bağlamak hep serbesttir. node test/son.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance,localStorage:{getItem(){return null},setItem(){},removeItem(){}}});
vm.runInContext('const R={ok:false};'+['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n')+';Object.assign(this,{G,World,WEAPONS});',ctx);
const {G,World,WEAPONS}=ctx;let kotu=0;const ok=(c,m)=>{if(!c){kotu++;console.log('KÖTÜ ',m);}};
const bos=()=>({press:{},mag:0,dir:0,aim:null,aimD:0,block:false,sprint:false});
const adim=(n,f,I)=>{for(let i=0;i<n;i++){G.pl.hp=G.maxHp();G.pl.st=G.maxSt();G.I={...bos(),...(I?I(i):{})};G.step(1/60);if(f&&f(i))return i;}return -1;};
// oyuncu ipliğin dibinde, yüzü ipliğe dönük
const dur=()=>{const p=G.pl;p.x=G.endX();p.z=G.endZ()+1.3;p.y=World.hAt(p.x,p.z);p.act=null;p.vx=p.vz=p.kx=p.kz=0;p.yaw=Math.PI;G.lock=null;};
const kur=cls=>{const Sv=G.newSave(0,'t',cls,'yok');Sv.fresh=true;Sv.lv=40;G.I=bos();G.load(Sv);dur();G.startBoss('son');const e=G.boss;G.foes.length=0;G.foes.push(e);e.x=G.endX()+1;e.z=G.endZ()+4;e.act=null;e.think=9;G.lock=null;return e;};
const oldur=e=>{G.kill(e,{n:[0,1,0],p:[e.x,e.y+1,e.z]},[0,1]);},salla=k=>i=>({press:{[k]:i%6===0},mag:0,dir:Math.PI});
for(const cls of ['surgun','cellat','haydut','nobet','kahin'])for(const k of ['light','heavy']){if(cls==='kahin'&&k==='light')continue; // asanın hafif vuruşu köz atar, iplik kesmez
 const e=kur(cls);dur();adim(8,null,salla(k));oldur(e);ok(G.threadUp===1,cls+' iplik belirmedi');const t0=G.t;let n=0;
 // boss ölürken de sonra da durmadan savuruyor
 const s=adim(600,()=>{n++;if(Math.hypot(G.pl.x-G.endX(),G.pl.z-G.endZ())>1.5||G.pl.z<G.endZ()+.5){const a=G.pl.act;dur();G.pl.act=a;}return G.state!=='play';},salla(k)),gec=G.t-t0;
 ok(s>=0,cls+' '+k+' iplik hiç kesilmedi');ok(gec>=2,cls+' '+k+' iplik '+gec.toFixed(2)+' sn sonra kesildi');ok(G.endHow==='kes',cls+' son '+G.endHow);if(cls==='surgun')console.log(cls,k,'durmadan savuran oyun saatiyle',gec.toFixed(2),'sn, gerçek',(n/60).toFixed(2),'sn sonra kesti');}
// bağlamak beklemez
{const e=kur('surgun');oldur(e);adim(3);dur();const u=G.findUse();ok(u&&/ipliği bağla/.test(u.txt),'bağlama yazısı yok: '+(u&&u.txt));if(u)u.fn();ok(G.endHow==='bagla'&&G.S.won==='bagla','bağlanamadı');}
// seçmeden çıkıp dönen hemen kesebilir
{const e=kur('surgun');oldur(e);const Sv=JSON.parse(JSON.stringify(G.S));G.load(Sv);ok(G.threadUp===1,'kayıttan dönünce iplik yok');G.foes.length=0;dur();const t0=G.t,s=adim(90,()=>G.state!=='play',salla('light'));ok(s>=0&&G.endHow==='kes','kayıttan dönünce kesilmedi');}
console.log(kotu?kotu+' sorun':'son tamam');process.exit(kotu?1:0);
