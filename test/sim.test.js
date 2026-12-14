// görüntüsüz dövüş testi: basit bir bot oyuncu her düşmanla dövüşür. node test/sim.test.js [tur]
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance,localStorage:{getItem(){return null},setItem(){}}});
const src=['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n');
vm.runInContext('const R={ok:false};'+src+';Object.assign(this,{G,AI,World,FOES,CLASSES,WEAPONS,Debris,dist,angTo,rnd,ARENA_BOSS});',ctx);
const {G,AI,World,FOES,CLASSES,WEAPONS,Debris,dist,angTo,ARENA_BOSS}=ctx;
const N=+process.argv[2]||6,DT=1/60,SK=+process.argv[4]||.8;
function input(){G.I={press:{},mag:0,dir:0,aim:null,aimD:0,block:false,sprint:false};}
// bot: gecikmeli tepki verir, kaçınır, açık bulunca vurur
function bot(skill){const p=G.pl,I=G.I;if(!(G.lock&&G.foes.includes(G.lock)))G.lock=G.foes.filter(q=>!q.dying).sort((a,b)=>dist(p,a)-dist(p,b))[0]||null;const e=G.lock;I.mag=0;I.sprint=false;I.block=false;if(!e)return;const D=dist(p,e),r=p.reach+.35+e.r;
 const seen=p._s||(p._s=new Map());let dz=null,dir=0,key=null;
 for(const q of G.foes)if(q.act&&q.act.type==='atk'){const m=q.act.m,A0=m.w+q.act.delay,left=(m.k==='leap'?A0+m.a:A0)-q.act.t,rng=(m.k==='leap'?99:m.k==='nova'?m.rad+.6:m.rng?m.rng[1]+(m.lunge||0)*.12:4);if(left<.15&&left>-.06&&dist(p,q)<rng+1&&m.dmg&&!['shot','orb','fan','wave','toll','threads','iai'].includes(m.k)){dz=q;key=q.act;const s=Math.random()<.5?1:-1;dir=angTo(q,p)+s*(q.f.boss?2.3:1.4);}}
 for(const q of G.proj)if(!q.own&&!(q.wait>0)){const dx=p.x-q.x,dz2=p.z-q.z,d2=Math.hypot(dx,dz2),v=Math.hypot(q.vx,q.vz);if(d2/v<.2&&(dx*q.vx+dz2*q.vz)>0){dz=q;key=q;dir=Math.atan2(q.vx,q.vz)+1.4;}}
 for(const q of G.fx){if(q.k==='ring'&&!q.own&&!(q.wait>0)&&!q.done){const R=Math.hypot(p.x-q.x,p.z-q.z);if(R-q.r>0&&(R-q.r)/q.spd<.14){dz=q;key=q;dir=Math.atan2(q.x-p.x,q.z-p.z);}}if((q.k==='line'||q.k==='zone')&&q.T-q.t<.16&&q.T-q.t>0){dz=q;key=q;dir=Math.atan2((q.x??p.x+1)-p.x,(q.z??p.z)-p.z)+Math.PI;}if(q.k==='acut'){const s=(p.x-q.x)*q.n[0]+(p.z-q.z)*q.n[1];if(s>q.d-2){I.mag=1;I.sprint=true;I.dir=Math.atan2(-q.n[0],-q.n[1]);return;}}}
 if(dz&&!seen.has(key)&&p.st>2){seen.set(key,1);if(Math.random()<skill){I.mag=1;I.dir=dir;I.press.roll=true;return;}}
 const busy=e.act&&e.act.type==='atk'&&e.act.t<e.act.m.w+e.act.delay+e.act.m.a, open=!e.act||e.act.type==='broken'||e.act.type==='stag'||e.act.type==='atk'&&!busy||e.act.type==='taunt'||e.act.type==='heal';
 const rec=e.act&&e.act.type==='atk'&&!busy?e.act.m.w+e.act.delay+e.act.m.a+e.act.m.r-e.act.t:0;if(p.hp<G.maxHp()*.55&&p.flask>0){if(D>6&&!busy||rec>.5&&D>3||e.act&&['broken','taunt'].includes(e.act.type)){I.press.heal=true;return;}if(D<9){I.mag=1;I.sprint=p.st>30;I.dir=angTo(e,p)+.5;return;}}
 if(D>r){I.mag=1;I.dir=angTo(p,e);I.sprint=p.st>60&&D>6;}else if(open&&p.st>34&&e.act)I.press.light=true;else if(!busy&&p.st>60&&Math.random()<.05)I.press.light=true;else{I.mag=.7;I.dir=angTo(p,e)+1.6;}}
function duel(foe,cls,lv,up,skill){const S=G.newSave(0,'bot',cls,'yok');S.fresh=true;for(let i=0;i<lv;i++){const ks=['can','day',cls==='kahin'?'irf':cls==='haydut'?'cev':'guc'];S.s[ks[i%3]]++;S.lv++;}S.weps[S.wp]=up;G.load(S);G.foes.length=0;input();const p=G.pl;const boss=FOES[foe].boss;let e;
 if(boss){const ar=World.arenas.find(a=>ARENA_BOSS[a.id]===foe);p.x=ar.cx;p.z=ar.cz+ar.r-3;p.y=ar.y;e=G.mkFoe(foe,ar.cx,ar.cz,{});e.arena=ar;G.startBoss(ar.id);}else{p.x=120;p.z=104;p.y=5;e=G.mkFoe(foe,120,99,{yaw:0});e.mode='hunt';}
 p.safe=[p.x,p.z];let t=0;while(t<240&&G.state==='play'){bot(skill);G.step(DT);t+=DT;if(Number.isNaN(p.x+p.hp+(e.hp||0)))throw Error('NaN '+foe);if(!G.foes.length&&t>1)break;}return{win:G.state==='play'&&!G.foes.length,t,hp:p.hp/G.maxHp(),left:Math.max(0,e.hp/e.hpM),flask:p.flask};}
const args=process.argv[3];const list=args?args.split(','):Object.keys(FOES);
for(const f of list){const boss=FOES[f].boss,out=[];for(const c of boss?['surgun','haydut','cellat','kahin']:['surgun','kahin']){let w=0,t=0,l=0,h=0;for(let i=0;i<N;i++){AI.learn={};const r=duel(f,c,boss?(f==='son'?45:22):4,boss?(f==='son'?5:2):0,SK);w+=r.win;t+=r.t;l+=r.left;h+=r.flask;}out.push(`${c}: ${w}/${N} ${(t/N).toFixed(0)}sn kalan%${(l/N*100).toFixed(0)} şişe${(h/N).toFixed(1)}`);}console.log(f.padEnd(9),out.join(' | '));}
console.log('kesik parça',Debris.list.length);
