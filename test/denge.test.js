// düşman seninle büyüyor mu, ileride ruh artıyor mu, yerinde sayana ruh bitiyor mu. node test/denge.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance,localStorage:{getItem(){return null},setItem(){}}});
const src=['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n');
vm.runInContext('const R={ok:false};'+src+';Object.assign(this,{G,AI,World,FOES,CLASSES,DIYAR,TABAN});',ctx);
const {G,World,FOES,CLASSES,DIYAR,TABAN}=ctx;let kotu=0;const ok=(c,m)=>{if(!c){kotu++;console.log('KÖTÜ ',m);}};
const yeni=(c='surgun')=>{const S=G.newSave(0,'t',c,'yok');S.fresh=true;G.load(S);return S;};
const YER={1:[120,173],2:[112,121],3:[80,150],4:[169,140],7:[170,181],8:[207,197],9:[158,48],6:[118,61]};
const koy=(t,z,o)=>{const [x,y]=YER[z];return G.mkFoe(t,x+.5,y+.5,o);};
const harca=S=>{while(S.souls>=G.cost(S.lv)){S.souls-=G.cost(S.lv);S.lv++;}};
const bic=e=>{const v=G.S.souls,i=G.foes.length;G.kill(e,{n:[0,1,0],p:[e.x,e.y+1,e.z]},[0,1]);return G.S.souls-v;};

// ── her düşmanın bir diyarı var ──
yeni();for(const e of G.foes)ok(DIYAR[e.dy],e.t+' diyarsız '+e.dy);for(const z in YER)ok(World.zoneAt(...YER[z])===+z,'ölçüm yeri kaymış '+z);for(const b in TABAN)ok(FOES[b].boss,'TABAN '+b);

// ── başlangıç eskisi gibi, sonra düşman büyür ama oyuncudan yavaş ──
for(const c of CLASSES){const S=yeni(c.id),k0=c.id==='kahin',vur=()=>k0?G.spell():G.atk();const e0=koy('artik',2);ok(e0.hp===FOES.artik.hp&&e0.hp===e0.hpM&&e0.ng===1&&e0.iq===FOES.artik.iq,c.id+' başlangıç değişti '+[e0.hp,e0.ng,e0.iq]);
 const a0=vur(),h0=G.maxHp();let once=e0;const ana=k0?'irf':c.s.cev>c.s.guc?'cev':'guc';
 for(const [lv,up] of [[16,1],[25,3],[40,5],[60,10]]){const S2=yeni(c.id);while(S2.lv<lv){S2.s[['can','day',ana][S2.lv%3]]++;S2.lv++;}S2.weps[S2.wp]=up;const e=koy('artik',2);ok(e.hpM>once.hpM&&e.ng>once.ng&&e.iq>=once.iq&&e.iq<=.95,`${c.id} sv${lv} düşman büyümedi`);
  const ben=vur()/a0*G.maxHp()/h0,o=e.hpM/e0.hpM*e.ng;ok(ben>o*1.1,`${c.id} sv${lv}+${up} gelişmek boşa: ben x${ben.toFixed(2)} o x${o.toFixed(2)}`);once=e;}}
{const S=yeni();for(const b in TABAN){S.lv=TABAN[b][0];S.weps.uzun=TABAN[b][1];const e=G.mkFoe(b,120,104);ok(e.hp===FOES[b].hp&&e.ng===1,b+' tabanda değişti');S.lv+=10;ok(G.mkFoe(b,120,104).hpM>e.hpM,b+' büyümedi');}}
// seviye atlayınca duranlar da büyür, yaralının yarası oranını korur
{const S=yeni(),e=G.foes[0];e.hp=e.hpM/2;S.lv=30;G.olcekle();ok(e.hpM>e.f.hp&&Math.abs(e.hp/e.hpM-.5)<1e-9,'olcekle oranı bozdu');}

// ── ileride daha çok ruh ──
{const S=yeni(),r=z=>G.odul(koy('sovalye',z));ok(r(1)<=r(2)&&r(2)<r(3)&&r(3)===r(4)&&r(4)===r(7)&&r(7)<r(8)&&r(8)<r(9)&&r(9)<r(6),'ruh sırası '+[1,2,3,4,7,8,9,6].map(r));console.log('şövalye: eşik',r(1),'kent',r(2),'orman/katedral/mahzen',r(3),'rasathane',r(9),'yarık',r(6));}

// ── yerinde sayan kasılamaz ──
const tur=z=>{const S=G.S;G.populate();let t=0;for(const e of [...G.foes])if(e.dy===z&&!e.f.boss&&!e.once){const s=G.odul(e);S.souls+=s;t+=s;}return t;};
for(const [z,c,n,enc] of [[1,'surgun',20,12],[1,'hic',20,8],[2,'surgun',10,18],[2,'surgun',20,20],[2,'hic',20,20]]){const S=yeni(c);let ilk=0,son=0;for(let i=0;i<n;i++){son=tur(z);ilk=ilk||son;harca(S);}console.log(`diyar ${z} ${c} ${n} tur: sv${S.lv}, ilk ${ilk} son ${son}`);ok(S.lv<=enc,'kasıldı sv'+S.lv);ok(son<ilk*.3,'ruh azalmadı '+son);}
{const S=yeni();for(let i=0;i<20;i++)tur(2);harca(S);ok(S.lv<=20,'biriktirerek kasıldı sv'+S.lv);}
{const S=yeni();S.lv=24;const t=tur(3);ok(t>4000,'orman vaktinde ruh vermiyor '+t);S.lv=22;const b=G.mkFoe('can',120,104),r0=G.odul(b);S.lv=60;ok(G.odul(b)===r0&&r0===FOES.can.souls,'boss ruhu oynadı');}
// kesince verilen ruh, tek seferlik söz, bölünen yarılar aynı diyardan
{const S=yeni();let soz=[];G.msg=t=>soz.push(t);const e=koy('artik',2);ok(bic(e)===83,'ödül verilmedi');S.lv=18;bic(koy('artik',2));bic(koy('artik',2));ok(soz.filter(t=>/doyurmuyor/.test(t)).length===1,'söz sayısı '+soz);const k=G.foes.length,q=koy('dikilmis',3);bic(q);const y=G.foes.slice(k);ok(y.length===2&&y.every(e=>e.dy===3),'yarılar');}

// ── yeni oyun+ ve eski kayıt ──
{const S=yeni();S.lv=45;S.weps.uzun=6;G.ngPlus();const e=G.foes.find(e=>e.t==='artik'&&e.dy===1);ok(e.hp===FOES.artik.hp*1.45&&Math.abs(e.ng-1.45)<1e-9&&G.doyum(e)===1,'NG+ başı '+[e.hp,e.ng,G.doyum(e)]);ok(G.odul(koy('sovalye',6))===Math.round(520*1.6*3),'NG+ ruh');S.lv=80;ok(koy('artik',2).hpM>e.hpM,'NG+ büyümedi');ok(G.doyum(koy('artik',2))<.01,'NG+ kasılıyor');}
for(const ng of [0,1]){const S=G.newSave(0,'t','hic','yok');delete S.lv0;delete S.up0;S.ng=ng;S.lv=40;S.weps.kirikk=4;G.load(S);ok(S.lv0===(ng?40:1)&&S.up0===(ng?4:0),'eski kayıt '+[ng,S.lv0,S.up0]);ok(G.foes.every(e=>e.hp>0&&Number.isFinite(e.hp+e.ng+e.iq)),'eski kayıt NaN');}
console.log(kotu?kotu+' KÖTÜ':'TAMAM');process.exit(kotu?1:0);
