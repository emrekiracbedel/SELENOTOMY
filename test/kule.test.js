// Çan Kulesi'nin doğu kanadı: çan ipleri, Zangoç, çırağın çağrısı, kestirme kapı. node test/kule.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance,localStorage:{getItem(){return null},setItem(){},removeItem(){}}});
const src=['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n');
vm.runInContext('const R={ok:false};'+src+';Object.assign(this,{G,AI,World,Giz,FOES,GREAT,ARENA_BOSS,cutProp});',ctx);const {G,World,Giz,FOES,GREAT,cutProp}=ctx;let kotu=0;const ok=(c,m)=>{if(!c){kotu++;console.log('KÖTÜ ',m);}};
const bos=()=>({press:{},mag:0,dir:0,aim:null,aimD:0,block:false,sprint:false});
const yeni=S=>{S=S||G.newSave(0,'t','surgun','yok');S.fresh=true;S.lv=23;G.I=bos();G.load(S);return S;};
const kes=p=>cutProp(p,{n:[0,1,0],p:[p.x,p.y+1,p.z]},[G.pl.x,G.pl.z],1,'hafif');
const odada=()=>{const a=World.arenas.find(q=>q.id==='zangoc'),p=G.pl;p.x=a.cx;p.z=a.cz+6;p.y=a.y;p.safe=[p.x,p.z];G.startBoss('zangoc');return G.boss;};
const B=()=>World.puz.zangoc.bells,adim=(n,f)=>{for(let i=0;i<n;i++){G.pl.hp=G.maxHp();G.I=bos();G.step(1/60);if(f&&f())return i;}return -1;};
// eski dört arenanın sırası değişmemeli: son bossun yeri sıra numarasıyla bulunuyor
yeni();ok(World.arenas[3].id==='son','son arena yerinden oynamış');ok(G.foes.filter(e=>e.t==='zangoc').length===1,'zangoç yok');
ok(!FOES.zangoc.drop.some(k=>GREAT.includes(k)),'ara boss büyük ruh veriyor');
// çekilen her çan bir halka, kesilen çan halka atmaz
for(const n of [0,1,3]){yeni();const e=odada();for(let i=0;i<n;i++)kes(B()[i]);ok(Giz.canlar().length===4-n,'kesilen çan sayısı '+n);adim(110);G.fx.length=0;e.act=null;ctx.AI.start(e,'x');let en=0;adim(130,()=>{en=Math.max(en,G.fx.filter(f=>f.k==='ring').length);return e.act&&e.act.k!=='x';});ok(en===4-n,n+' çan kesikken '+en+' halka');}
// ip çekilirken kesilirse sarsılır, boşta kesilirse sarsılmaz
{yeni();const e=odada();adim(110);e.act=null;kes(B()[0]);ok(!(e.act&&e.act.type==='broken'),'boşta kesilince sarsıldı');ctx.AI.start(e,'x');adim(30);kes(B()[1]);ok(e.act.type==='broken','çekerken kesilince sarsılmadı');}
// kilitliyken: zangoç uzaktaysa vuruş dibindeki ipi keser, yakındaysa zangoca gider
for(const uzak of [1,0]){yeni();const e=odada(),p=G.pl,b=B()[1];adim(110);p.x=b.x-1;p.z=b.z+1;p.act=null;e.x=uzak?141.5:p.x-1.6;e.z=uzak?69:p.z+1;e.act={type:'stag',t:0,T:3};G.lock=e;const h=e.hp;for(let i=0;i<40;i++){G.I=bos();G.I.press.light=i===0;G.step(1/60);}ok(uzak?b.down&&e.hp===h:!b.down&&e.hp<h,'kilitliyken '+(uzak?'uzak':'yakın')+' vuruş: ip '+!!b.down+' can '+(h-e.hp));}
// ikinci evrede ipler yeniden asılır, ilk işi çekmek olur
{yeni();const e=odada();adim(110);B().forEach(kes);ok(!Giz.canlar().length,'hepsi kesilmedi');e.hp=e.hpM*.5;let x=0;adim(480,()=>{if(e.act&&e.act.k==='x')x=1;return x;});ok(e.phase2&&Giz.canlar().length===4&&x,'ikinci evre '+!!e.phase2+' çan '+Giz.canlar().length+' çekti '+x);
 // ölünce çanlar susar, kapılar açılır, ödül gelir, kayıttan dönünce de öyle kalır
 G.pl.hp=G.maxHp();G.kill(e,{n:[0,1,0],p:[e.x,e.y+1,e.z]},[0,1]);ok(G.S.dead.zangoc&&!Giz.canlar().length,'ölünce çan kaldı');ok(G.S.weps.zincir===0&&G.S.inv.kirik>=1,'ödül gelmedi');ok(World.arenas[4].gates.every(g=>g.open),'sis açılmadı');ok(!GREAT.some(k=>G.has(k)),'büyük ruh sayıldı');
 const S=JSON.parse(JSON.stringify(G.S));yeni(S);ok(!G.foes.some(q=>q.t==='zangoc')&&!Giz.canlar().length&&World.arenas[4].gates.every(g=>g.open),'kayıttan dönünce bozuldu');}
// ölüp dirilince çanlar yerinde
{yeni();odada();kes(B()[2]);G.toKor();ok(Giz.canlar().length===4,'dirilince çan eksik');}
// çırak: uyuyanları uyandırır ve coşturur, uzaktakileri değil
{yeni();G.foes.length=0;const p=G.pl;p.x=141;p.z=82;p.y=6;const c=G.mkFoe('cirak',141,88,{}),y=G.mkFoe('nobetci',146,90,{}),u=G.mkFoe('nobetci',136,79.9+14,{});u.x=120;u.z=87;u.y=5;c.mode='hunt';ctx.AI.start(c,'c');adim(80);ok(y.mode==='hunt'&&y.cosku>0,'çırak yanındakini uyandırmadı');ok(!u.cosku,'çırak uzaktakini coşturdu');}
// kestirme kapı yalnız kuzeyden açılır
{yeni();const g=World.gates.find(g=>g.id==='kule_ic'),p=G.pl;p.x=g.x;p.z=g.z+1.5;G.useGate(g);ok(!g.open,'kapı Kor tarafından açıldı');p.z=g.z-1.5;G.useGate(g);ok(g.open&&G.S.gates.kule_ic,'kapı kuzeyden açılmadı');}
console.log(kotu?kotu+' sorun':'kule tamam');process.exit(kotu?1:0);
