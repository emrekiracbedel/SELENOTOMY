// Mahzen'in alt katı: boğulanlar, suda görünen kapı, yansıma boss'u, ayna yüzüğü, kestirme. node test/mahzen.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance,localStorage:{getItem(){return null},setItem(){},removeItem(){}}});
const src=['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n');
vm.runInContext('const R={ok:false};'+src+';Object.assign(this,{G,AI,World,FOES,GREAT,CLASSES,WEAPONS,WATER,hurtPlayer});',ctx);const {G,AI,World,FOES,GREAT,CLASSES,WEAPONS,WATER}=ctx;let kotu=0;const ok=(c,m)=>{if(!c){kotu++;console.log('KÖTÜ ',m);}};
const bos=()=>({press:{},mag:0,dir:0,aim:null,aimD:0,block:false,sprint:false});
const yeni=(S,c='surgun')=>{S=S||G.newSave(0,'t',c,'yok');S.fresh=true;S.lv=28;G.I=bos();G.load(S);return S;};
const adim=(n,f,olum)=>{for(let i=0;i<n;i++){if(!olum)G.pl.hp=G.maxHp();G.I=bos();G.step(1/60);if(f&&f())return i;}return -1;};
const koy=(x,z)=>{const p=G.pl;p.x=x;p.z=z;p.y=World.hAt(x,z);p.safe=[x,z];p.act=null;};
const sir=()=>World.secrets.find(s=>s.id==='g_su'),arena=()=>World.arenas.find(a=>a.id==='yansi'),tek=t=>{for(let i=G.foes.length-1;i>=0;i--)if(!t(G.foes[i]))G.foes.splice(i,1);};
const ac=()=>World.cutGate(sir().door),bolum=()=>{ac();const a=arena();koy(a.cx+6,a.cz);tek(e=>e.t==='yansi');G.startBoss('yansi');return G.boss;};
const varir=(x0,z0,x1,z1)=>{const s=new Set(),q=[[x0|0,z0|0]];s.add(q[0].join());while(q.length){const[x,z]=q.pop(),h=World.hAt(x,z);if(x===(x1|0)&&z===(z1|0))return true;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b,H=World.hAt(X,Z);if(World.solid(X,Z)||H<=-99||Math.abs(H-h)>.6||s.has(X+','+Z))continue;s.add(X+','+Z);q.push([X,Z]);}}return false;};
// yerleşim: son arena yerinde, boss isteğe bağlı, kapı baştan gizli, açılınca yol var
{yeni();ok(World.arenas[3].id==='son','son arena yerinden oynamış');ok(!FOES.yansi.drop.flat().some(k=>GREAT.includes(k)),'gizli boss büyük ruh veriyor');const a=arena(),g=World.gates.find(g=>g.arena==='yansi');ok(g&&a.gizli===sir()&&g.gizli===sir()&&!sir().open,'arena baştan görünüyor');
 World.openGate(g);ok(!varir(200,224,a.cx,a.cz),'kapı açılmadan arenaya giriliyor');ac();ok(sir().open&&varir(200,224,a.cx,a.cz),'kapı açılınca yol yok');
 const S=JSON.parse(JSON.stringify(G.S));S.gates.g_su=1;yeni(S);ok(sir().open&&G.foes.some(e=>e.t==='yansi'),'kayıttan dönünce kapı kapandı');}
// her sınıf sudaki kapıyı her yerinden kırar, büyüyle de
for(const c of CLASSES)for(const z of [223.5,224.5,225.5]){yeni(null,c.id);tek(()=>false);koy(189,z);G.pl.yaw=-Math.PI/2;for(let i=0;i<80;i++){G.I=bos();G.I.aim=-Math.PI/2;G.I.press.light=i===0;G.step(1/60);}ok(sir().open,c.id+' sudaki kapıyı kıramadı z '+z);}
// Kor'dan salona yürünür, kestirme yalnız salon tarafından açılır
{yeni();ok(varir(181,202,205,224),'Kor odasından salona yol yok');const g=World.gates.find(g=>g.id==='sarnic');koy(g.x,g.z-1.5);G.useGate(g);ok(!g.open,'kestirme Kor tarafından açıldı');koy(g.x,g.z+1.5);G.useGate(g);ok(g.open&&G.S.gates.sarnic,'kestirme salondan açılmadı');}
// boğulanlar suda durur, kilitlenmez, yaklaşınca kalkar, uzaktakini öbürünün uyanması kaldırmaz
{yeni();const L=G.foes.filter(e=>e.t==='bogulan');ok(L.length===7,'boğulan sayısı '+L.length);for(const e of L)ok(World.matAt(e.x,e.z)===WATER&&e.calm,'boğulan kuruda '+e.x+','+e.z);
 const e=L.find(e=>Math.abs(e.x-194.5)<1);tek(q=>q===e);koy(e.x+8,e.z);adim(30);ok(e.calm,'uzaktan kalktı');ok(G.nearLock(20)===null,'suyun altındakine kilitlendi');koy(e.x+1.6,e.z);let cik=0,alt=0;adim(150,()=>{if(e.act&&e.act.type==='cik'){cik=1;alt=Math.min(alt,e.lift);}return e.mode==='hunt'&&!e.act;});ok(cik&&alt<-1&&!e.calm&&e.mode==='hunt','boğulan kalkmadı '+[cik,alt,e.mode]);adim(5);ok(!(e.lift<0)||e.act&&e.act.k==='v','boğulan suda kaldı '+e.lift);ok(G.nearLock(20)===e,'kalkana kilitlenmiyor');}
// uyurken vurulan iki kat yer
{yeni();const e=G.foes.find(e=>e.t==='bogulan');const h=e.hpM;G.hitFoe(e,50,5,[0,1],{n:[0,1,0],p:[e.x,e.y+1,e.z]},{});const c=h-e.hp;ok(c>=90,'uyuyana tek kat '+c);}
// boss oyuncunun sınıfını ve silahını alır, dövüş ortasında silah değişse de
for(const c of CLASSES){yeni(null,c.id);const e=G.foes.find(e=>e.t==='yansi');ok(e.wpModel===WEAPONS[G.S.wp].model&&e.look.head===G.cls().look.head&&e.reach>=1.15&&e.reach<=1.85,c.id+' yansıması başka '+[e.wpModel,e.look.head,e.reach]);}
{yeni();const e=bolum();G.S.weps.tokmak=0;G.S.wp='tokmak';adim(400,()=>e.wpModel===WEAPONS.tokmak.model);ok(e.wpModel===WEAPONS.tokmak.model,'silah değişince yansıma değişmedi');}
// büyü atan yansıma yalnız büyü silahına karşı
for(const [c,bek] of [['surgun',0],['kahin',1]]){yeni(null,c);const e=bolum();let n=0;for(let i=0;i<40;i++){e.act=null;e.cd={};koy(arena().cx,arena().cz);e.x=G.pl.x+6;e.z=G.pl.z;e.hp=e.hpM;adim(60,()=>{if(e.act&&e.act.k==='o'){n++;return 1;}return 0;});}ok(bek?n>3:!n,c+' yansıması büyü attı '+n);}
// ikinci evre: dalar, altta vurulmaz ve kilit düşer, işaretin olduğu yere vurur, sudan ayrılmaz, iz bırakmadan döner
{yeni();const e=bolum();G.toggleLock&&(G.lock=e);adim(140);G.lock=e;e.act=null;e.hp=e.hpM*.5;let dip=0,kilit=1,vur=0,disari=0,mark=null,cik=null,onca=0;
 adim(900,()=>{if(e.dip){if(!dip){dip=1;}onca++;if(G.lock===e)kilit=2;const h=e.hp;G.hitFoe(e,80,5,[0,1],{n:[0,1,0],p:[e.x,e.y+1,e.z]},{});if(e.hp!==h)vur++;if(World.matAt(e.x,e.z)!==WATER)disari++;const m=G.fx.find(f=>f.k==='mark');if(m)mark=[m.x,m.z,m.T];}else if(dip){cik=[e.x,e.z];return 1;}return 0;});
 ok(e.phase2&&dip,'ikinci evrede dalmadı');ok(kilit===1,'dalınca kilit kaldı');ok(!vur,'suyun altında vuruldu '+vur);ok(!disari,'dalınca sudan çıktı '+disari);ok(mark&&cik&&Math.hypot(mark[0]-cik[0],mark[1]-cik[1])<.4&&mark[2]>=.6,'işaretten başka yere çıktı '+[mark,cik]);ok(onca>90,'dalış kısa '+onca);ok(G.lock===e,'çıkınca kilit dönmedi');adim(80);ok(!e.dip&&!(e.lift<0)||e.act&&e.act.k==='v','dalış izi kaldı');}
// dalarken bayılırsa ya da oyuncu ölürse suyun altında kalmaz
{yeni();const e=bolum();adim(140);e.act=null;AI.start(e,'v');adim(50);e.act=null;adim(3);ok(!e.dip&&!(e.lift<0),'yarım dalış kaldı');}
// içerken vurulursa şişesi kırılır
{yeni();const e=bolum();adim(140);e.flask=1;e.act={type:'heal',t:.3,T:1.35};G.hitFoe(e,10,2,[0,1],{n:[0,1,0],p:[e.x,e.y+1,e.z]},{});ok(e.act&&e.act.type==='broken'&&!e.flask,'şişe kırılmadı');}
// kesilince ödül, kapı açık, kayıttan sonra dönmez
{yeni();const e=bolum();adim(140);G.kill(e,{n:[0,1,0],p:[e.x,e.y+1,e.z]},[0,1]);ok(G.S.dead.yansi&&G.S.inv.yuzuk_ayna===1&&G.S.inv.tas>=3,'ödül gelmedi');ok(!GREAT.some(k=>G.has(k)),'büyük ruh sayıldı');const S=JSON.parse(JSON.stringify(G.S));yeni(S);ok(!G.foes.some(q=>q.t==='yansi')&&World.gates.filter(g=>g.arena==='yansi').every(g=>g.open),'kayıttan dönünce bozuldu');}
// ayna yüzüğü: öldüren darbeyi bir kez alır, Kor'da geri gelir, düşmeye yaramaz
{yeni();G.S.inv.yuzuk_ayna=1;G.S.rings=['yuzuk_ayna'];const p=G.pl,vur=()=>{p.iv=0;p.act=null;p.hp=5;ctx.hurtPlayer(400,null,[0,1],{n:[0,1,0],p:[p.x,p.y+1,p.z]},'melee');};vur();ok(G.state==='play'&&p.hp>5&&G.S.ayna===1,'yüzük kurtarmadı '+[G.state,p.hp]);
 const k=World.kors.find(k=>k.id==='sarnic');G.S.lit.sarnic=1;G.rest(k);ok(!G.S.ayna,'dinlenince yansıma dönmedi');G.pl.act=null;vur();ok(G.state==='play','ikinci kez kurtarmadı');vur();ok(G.state==='dead','yüzük iki kez kurtardı');}
{yeni();G.S.rings=['yuzuk_ayna'];G.S.inv.yuzuk_ayna=1;const p=G.pl;p.hp=5;ctx.hurtPlayer(400,null,[0,1],{n:[0,1,0],p:[p.x,p.y+1,p.z]},'fall');ok(G.state==='dead'&&!G.S.ayna,'yüzük düşmeyi kurtardı');}
console.log(kotu?kotu+' sorun':'mahzen tamam');process.exit(kotu?1:0);
