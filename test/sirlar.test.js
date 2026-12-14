// sandıklar, gizli odalar ve bulmacalar gerçek vuruşlarla açılıyor mu? node test/sirlar.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const depo={};const ctx=vm.createContext({console,Math,performance,localStorage:{getItem:k=>depo[k]??null,setItem:(k,v)=>{depo[k]=v;},removeItem:k=>{delete depo[k];}}});
const src=['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n');
vm.runInContext('const R={ok:false};'+src+';Object.assign(this,{G,AI,World,Giz,FOES,CLASSES,WEAPONS,ITEMS,LORE,Debris,Save,dist,angTo,stand});',ctx);
const {G,AI,World,Giz,CLASSES,WEAPONS,ITEMS,LORE,Debris,Save,dist,angTo,stand}=ctx;let kotu=0;const ok=(c,m)=>{if(!c){kotu++;console.log('KÖTÜ ',m);}return c;};
const girdi=()=>{G.I={press:{},mag:0,dir:0,aim:null,aimD:0,block:false,sprint:false};};
const yeni=(cls,mob)=>{const S=G.newSave(0,'t',cls,'yok');S.fresh=true;girdi();G.load(S);if(!mob)G.foes.length=0;G.pl.hp=1e9;return G.pl;};
const koy=(x,z,y)=>{const p=G.pl;p.x=x;p.z=z;p.y=World.hAt(x,z);p.safe=[x,z];p.act=null;p.st=999;p.oz=999;p.vx=p.vz=p.kx=p.kz=0;};
const adim=s=>{for(let i=0;i<s*60;i++){G.pl.st=Math.max(G.pl.st,60);G.step(1/60);}};
// hedefin çevresinde durulabilecek bir yer bul
const yanas=(o,m=1.15,ac)=>{for(const r of[m,m+.2,m-.15,m+.4])for(let i=0;i<24;i++){const a=(ac??0)+i*Math.PI/12*(i%2?1:-1)*.5*2,x=o.x+Math.sin(a)*r,z=o.z+Math.cos(a)*r;if(World.hAt(x,z)>-99&&!World.solid(x,z)&&stand(x,z,World.hAt(x,z),.3,false)&&Math.abs(World.hAt(x,z)-o.y)<1.3){koy(x,z);return true;}}return false;};
const vur=(o,k,sn=1.9)=>{const p=G.pl;p.act=null;p.combo=0;p.yaw=angTo(p,o);G.I.aim=p.yaw;G.I.aimD=dist(p,o);G.I.press[k]=true;adim(sn);};
function flood(){const N=World.N,seen=new Uint8Array(N*N),q=[[Math.floor(World.start.x),Math.floor(World.start.z)]];seen[World.I(...q[0])]=1;while(q.length){const[x,z]=q.pop(),h=World.hAt(x,z);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b;if(World.solid(X,Z))continue;const H=World.hAt(X,Z);if(H<=-99||H-h>.6||h-H>1.05)continue;const i=World.I(X,Z);if(!seen[i]){seen[i]=1;q.push([X,Z]);}}}return(x,z)=>!!seen[World.I(Math.floor(x),Math.floor(z))];}

// 1) harita: önce kapalı, sonra açık
yeni('surgun');for(const g of World.gates)if(g.kind!=='seal')World.openGate(g);{const r=flood();for(const c of World.chests){const gizli=c.sec&&c.sec.door||c.sec&&c.sec.gate||c.need;ok(gizli?!r(c.x,c.z):r(c.x,c.z),'açılmadan önce '+c.id+(gizli?' ulaşılıyor':' ulaşılmıyor'));}
 for(const s of World.secrets){const k=s.door?s.door.gateCells:s.gate?s.gate.cells:null;if(!k)continue;ok(k.some(([x,z])=>[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>r(x+a,z+b))),'kapının önüne varılmıyor '+s.id);}
 for(const n of World.notes)ok([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>r(n.x+a,n.z+b)),'yazı '+n.id);for(const p of[...World.puz.can.bells,...World.puz.heykel.idols,...World.puz.fener.lamps,World.puz.heykel.mum])ok(r(p.x,p.z),'bulmaca parçası ulaşılmaz '+p.kind+' '+p.x+','+p.z);
 for(const s of World.spawns)ok(r(s.x,s.z),'mob '+s.t+' '+s.x+','+s.z);}
for(const s of World.secrets)if(s.door)World.cutGate(s.door);else if(s.gate)World.openGate(s.gate);else World.openSecret(s);{const r=flood();for(const c of World.chests)ok(r(c.x,c.z)||[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>r(c.x+a,c.z+b)),'açıldıktan sonra ulaşılmıyor '+c.id);}
const say={};for(const c of World.chests){const z=World.zoneAt(c.x,c.z);say[z]=(say[z]||0)+1;}console.log('sandık:',World.chests.length,JSON.stringify(say),'| sandık kılığında:',World.spawns.filter(s=>s.t==='sandik').length);

// 2) her sınıf: duvarı kes, sandığı hafif vuruşla aç
for(const c of CLASSES){yeni(c.id);let d1=0,s1=0;for(const s of World.secrets)if(s.door){const g=s.door;ok(!s.open||g.kind!=='fake','baştan açık '+s.id);const f=g.gateCells[0];let yer=false;for(const[a,b]of[[0,1],[1,0]])if(!World.solid(f[0]+a,f[1]+b)&&World.hAt(f[0]+a,f[1]+b)>-99&&!World.B[World.I(f[0]+a,f[1]+b)]){koy(g.x+a*1.15,g.z+b*1.15);yer=true;break;}ok(yer,'yer yok '+s.id);vur(g,'light');if(ok(g.dead&&s.open&&G.S.gates[s.id],c.id+' hafif vuruşla açamadı '+s.id+' '+(G.pl.x-g.x).toFixed(2)))d1++;}
 for(const s of World.secrets)if(s.gate)World.openGate(s.gate);else if(!s.open)World.openSecret(s);
 for(const k of World.chests){const n0=JSON.stringify(G.S.inv);if(!ok(yanas(k,1.2,Math.PI/4),'yanaşamadı '+k.id))continue;vur(k,'light');if(ok(k.open&&G.S.items[k.id],c.id+' sandığı açamadı '+k.id)){s1++;for(const[i,n]of[k.main,...k.extra])ok(i.startsWith('W:')?G.S.weps[i.slice(2)]!==undefined:(G.S.inv[i]||0)>=n,k.id+' içinden çıkmadı '+i);}}
 console.log(c.id.padEnd(7),'duvar',d1,'sandık',s1);}
// ağır vuruş: yan parçalar kırılır, asıl eşya kalır
for(const c of CLASSES){yeni(c.id);const k=World.chests.find(q=>q.id==='s_cikinti');yanas(k,1.3);const n=G.S.inv.solgun||0;vur(k,'heavy');ok(k.open&&G.S.inv.tas===4&&(G.S.inv.solgun||0)===n,c.id+' ağır vuruş: '+JSON.stringify(G.S.inv)+k.open);}
// düşman vuruşu sandığı açmaz
{yeni('surgun');const k=World.chests.find(q=>q.id==='s_cikinti');ctx.k=k;vm.runInContext("cutProp(k.p,{n:[0,1,0],p:[k.x,k.y+.5,k.z]},[k.x+1,k.z]);explode(k.x,k.y,k.z,2.9,78,null,null);",ctx);ok(!k.open,'düşman açtı');koy(k.x,k.z+1.6);vm.runInContext("explode(k.x,k.y,k.z,2.7,50,true);",ctx);ok(k.open,'testi açmadı');}

// 3) çanlar, heykeller, fenerler
const cozum={can:()=>[1,2,3,4].map(n=>World.puz.can.bells.find(b=>b.no===n))};
for(const c of CLASSES){yeni(c.id);const B=World.puz.can;const cal=b=>{ok(yanas(b,1.25,Math.PI/4),'çana yanaşamadı '+b.no);const once=B.bells.filter(q=>q.down).length;vur(b,'light');ok(b.down||!Giz.seq.length,c.id+' çan '+b.no+' çalmadı');ok(B.bells.filter(q=>q.down).length<=once+1||!Giz.seq.length,c.id+' iki çan birden');};
 for(const b of [4,3,2,1].map(n=>B.bells.find(q=>q.no===n)))cal(b);adim(2);ok(!B.gate.open&&B.bells.every(b=>!b.down),c.id+' yanlış sıra kabul edildi');ok(!Debris.list.some(q=>q.tag&&q.tag.sp==='can'),'çan parçası kaldı');for(const b of cozum.can())cal(b);adim(2);ok(B.gate.open&&G.S.gates.m_can,c.id+' çan bulmacası açılmadı');
 const H=World.puz.heykel,mum=()=>{koy(H.mum.x,H.mum.z+.9);const u=G.findUse();ok(u&&u.txt==='Kandili yak','kandil istemi yok: '+(u&&u.txt));u&&u.fn();adim(2);};
 const kis=(p,n)=>{for(let i=0;i<n;i++){koy(p.x,p.z+1.25);const L=H.idols.map(q=>q.lv);vur(p,'light');const M=H.idols.map(q=>q.lv);ok(M.every((v,j)=>H.idols[j]===p?v===L[j]-1:v===L[j]),c.id+' heykel '+L+' → '+M);}};
 kis(H.idols[0],1);mum();ok(!H.gate.open&&H.idols.every(p=>p.lv===4),c.id+' yanlış boy kabul edildi');for(const p of H.idols)kis(p,4-p.tgt);mum();ok(H.gate.open&&G.S.gates.m_heykel,c.id+' heykel bulmacası açılmadı');
 const F=World.puz.fener,sondur=p=>{ok(yanas(p,1.15,Math.PI/4),'fenere yanaşamadı');const n=F.lamps.filter(q=>q.out).length;vur(p,'light',p.cold?.75:1.9);ok(p.out,c.id+' fener sönmedi '+p.x+','+p.z+' oyuncu '+G.pl.x.toFixed(2)+','+G.pl.z.toFixed(2)+' '+G.state);ok(F.lamps.filter(q=>q.out).length<=n+1,c.id+' iki fener birden '+p.x);};
 sondur(F.lamps[0]);sondur(F.lamps.find(q=>q.cold));adim(2.4);ok(F.lamps.every(p=>!p.out)&&!F.sec.open,c.id+' fenerler geri yanmadı');for(const p of F.lamps)if(!p.cold)sondur(p);adim(3);ok(F.sec.open&&G.S.gates.m_fener,c.id+' köprü çıkmadı');
 // köprüden yürü
 koy(101.5,51);G.I.aim=null;G.I.mag=1;G.I.dir=-Math.PI/2;for(let i=0;i<60*4&&G.pl.x>88.8;i++)G.step(1/60);ok(G.pl.x<90&&G.state==='play',c.id+' köprüden geçemedi x='+G.pl.x.toFixed(1)+' '+G.state);girdi();
 // kayıt
 G.quietSave();const S2=Save.get(0);G.load(S2);ok(World.puz.can.gate.open&&World.puz.heykel.gate.open&&World.puz.fener.sec.open&&World.puz.can.bells.every(b=>b.down)&&World.puz.heykel.idols.every(p=>p.lv===p.tgt)&&World.puz.fener.lamps.every(p=>p.cold?!p.dead:p.dead),c.id+' kayıttan sonra bulmacalar');}
console.log('bulmacalar: altı sınıfla yanlış ve doğru denendi');
// yeni oyun+ her şeyi kapatır
G.ngPlus();ok(!World.puz.can.gate.open&&!World.puz.fener.sec.open&&World.chests.every(c=>!c.open),'yeni oyun+ kapatmadı');

// 4) sandık kılığındaki
{yeni('surgun',1);const M=()=>G.foes.filter(e=>e.f.mimic);ok(M().length===3,'sayı '+M().length);const e=M()[0];G.foes=G.foes.filter(q=>q===e);koy(e.x,e.z+3);G.I.aim=0;const x0=e.x;AI.noise(G.pl,9);adim(6);ok(e.calm&&e.mode==='idle','sese uyandı');ok(G.nearLock(15)===null,'uyurken kilitleniyor');koy(e.x,e.z+.95);G.I.mag=1;G.I.dir=Math.PI;adim(.6);ok(Math.abs(e.x-x0)<.001&&e.calm,'itilince kaydı');girdi();koy(e.x,e.z+1.2);const u=G.findUse();ok(u&&u.txt==='İncele','istem '+(u&&u.txt));u.fn();ok(e.calm,'ilk bakışta uyandı');adim(4);ok(!e.calm&&e.mode==='hunt','yanında durunca uyanmadı');
 const b=G.mkFoe('sandik',e.x,e.z);b.calm=1;b.once='t_deneme';b.drop=[['yuzuk_ac',1]];G.foes=[b];koy(b.x,b.z+1.2);const h0=b.hp;vur(b,'light');console.log('uykuda ilk vuruş:',Math.round(h0-b.hp));ok(b.hp<h0&&!b.calm,'vurunca uyanmadı');for(let i=0;i<6&&G.foes.includes(b);i++){b.hp=1;b.iv=0;G.pl.hp=G.maxHp();yanas(b,1.2);vur(b,'light');}/* sıçrayıp kaçarsa yeniden dene */ok(!G.foes.includes(b)&&G.S.items.t_deneme&&G.S.inv.yuzuk_ac,'ölünce vermedi '+b.hp);G.populate();}
// 5) yeni eşyalar gerçekten iş görüyor mu
{const p=yeni('kahin');koy(120.5,206.5);p.oz=99;G.S.wp='asa';G.S.weps.asa=0;const at=()=>{G.proj.length=0;p.act=null;p.yaw=0;G.I.aim=0;G.I.press.light=true;let m=0;for(let i=0;i<40;i++){p.oz=99;G.step(1/60);m=Math.max(m,G.proj.length);}return[m,G.proj[0]&&G.proj[0].dmg];};const a=at();adim(1);G.give('ok_catal',1);const b=at();console.log('asa ışığı',a,'çatal',b);ok(a[0]===1&&b[0]===2,'çatal ışık');}
{const run=r=>{const p=yeni('surgun');if(r){G.give(r,1);G.S.rings=[r,null];}return p;};const p=run('yuzuk_yanki');ok(G.ring('yuzuk_yanki'),'yüzük takılmadı');const e=G.mkFoe('artik',p.x,p.z+1.2);p.act={type:'roll',t:.1,T:.6};p.iv=.3;e.act={type:'atk'};p.st=20;ctx.e=e;const s=vm.runInContext("hurtPlayer(50,e,{})",ctx);console.log('takla sonucu',s,'stamina 20 →',p.st);ok(s==='dodge'&&p.st===44,'yankı');vm.runInContext("hurtPlayer(50,e,{})",ctx);ok(p.st===44,'aynı saldırıda iki kez');
 for(const r of[null,'yuzuk_ac']){run(r);const f=G.mkFoe('artik',120.5,205.3);const n=G.S.souls;for(let k=0;k<8&&(!k||G.foes.includes(f));k++){f.hp=1;f.iv=0;G.foes=[f];koy(120.5,206.5);f.x=120.5;f.z=205.3;vur(f,'light');};adim(4);ok(!G.foes.includes(f),'ölmedi');console.log('ruh',r||'yüzüksüz',G.S.souls-n);}}
for(const k in ITEMS)ok(LORE[k],'hikâye yok '+k);for(const k in WEAPONS)ok(LORE[k],'hikâye yok '+k);
console.log(kotu?kotu+' sorun':'hepsi tamam');process.exit(kotu?1:0);
