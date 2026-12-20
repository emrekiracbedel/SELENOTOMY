// Ara kareler: ekran 60'tan hızlı yenilenirken koşan beden titremez, çizimden sonra herkes tam yerine döner. node test/ara.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance,localStorage:{getItem(){return null},setItem(){},removeItem(){}}});
vm.runInContext('const R={ok:false};'+['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n')+';Object.assign(this,{G,World});',ctx);
const {G,World}=ctx;let kotu=0;const ok=(c,m)=>{if(!c){kotu++;console.log('KÖTÜ ',m);}};
const S=G.newSave(0,'t','surgun','yok');S.fresh=true;G.I={press:{},mag:0};G.load(S);const p=G.pl;
const koy=()=>{p.x=105;p.z=190.5;p.y=World.hAt(105,190.5);p.act=null;p.vx=p.vz=p.kx=p.kz=0;G.state='play';};
// her hızda: kareden kareye alınan yol, gereken yoldan ne kadar sapıyor
for(const hz of [50,60,75,120,144,165,240])for(const oynak of [0,.0015]){koy();let acc=0,son=null,en=0,ham=0,hamSon=null;const top=[p,...G.foes];
 for(let i=0;i<hz*2;i++){const dt=1/hz+Math.sin(i*12.9)*oynak;acc+=dt;while(acc>=1/60){G.adimOnce();G.I={press:{},mag:1,dir:Math.PI/2,aim:null,aimD:0,block:false,sprint:false};G.step(1/60);acc-=1/60;}
  const once=top.map(e=>[e.x,e.y,e.z,e.yaw,e.walk,e.act&&e.act.t].join());G.araKare(acc*60);const x=p.x;G.araBitti();ok(top.every((e,j)=>[e.x,e.y,e.z,e.yaw,e.walk,e.act&&e.act.t].join()===once[j]),'yerine dönmedi');
  if(i>hz*.8&&i<hz*1.6){if(son!==null){en=Math.max(en,Math.abs(x-son-p.spd*dt));ham=Math.max(ham,Math.abs(p.x-hamSon-p.spd*dt));}son=x;hamSon=p.x;}else son=null;}
 ok(en<.004,hz+' karede titreme '+en.toFixed(4));if(!oynak&&hz===144)console.log('144 karede sapma: önce',ham.toFixed(3),'şimdi',en.toFixed(4),'birim');}
// ışınlanan biri iki yerin arasında görünmez
koy();G.adimOnce();p.x+=9;G.araKare(.5);ok(Math.abs(p.x-114)<1e-9,'ışınlanma arada çizildi');G.araBitti();
// dönüş kısa yoldan: 3.1'den -3.1'e
koy();p.yaw=3.1;G.adimOnce();p.yaw=-3.1;G.araKare(.5);ok(Math.abs(Math.cos(p.yaw)+1)<.01,'ters yöne döndü '+p.yaw);G.araBitti();ok(p.yaw===-3.1,'yön geri gelmedi');
console.log(kotu?kotu+' sorun':'ara tamam');process.exit(kotu?1:0);
