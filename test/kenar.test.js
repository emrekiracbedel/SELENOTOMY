// Uçurum kenarı: taklayla ya da itilerek tam kenara gelen kilitlenmez, yürüyerek de kimse boşluğa düşmez. node test/kenar.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance,localStorage:{getItem(){return null},setItem(){},removeItem(){}}});
vm.runInContext('const R={ok:false};'+['00-dil.js','01-math.js','03-world.js','04-data.js','05-rig.js','06-game.js','06a-sirlar.js','06b-demirci.js','06c-mola.js','06d-sahne.js','07-ai.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n')+';Object.assign(this,{G,World});',ctx);const {G,World:W}=ctx;let kotu=0;const ok=(c,m)=>{if(!c){kotu++;console.log('KÖTÜ ',m);}};
const S=G.newSave(0,'t','surgun','yok');S.fresh=true;G.I={press:{},mag:0};G.load(S);G.foes.length=0;const p=G.pl,N=W.N,bos=(x,z)=>W.hAt(x,z)<=-90;let n=0,kilit=0,dustu=0;const ornek=[];
let t=7;const rnd=()=>(t=(t*16807)%2147483647)/2147483647;
for(let z=2;z<N-2;z++)for(let x=2;x<N-2;x++){if(bos(x+.5,z+.5)||W.solid(x+.5,z+.5))continue;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){if(!bos(x+.5+a,z+.5+b)||W.solid(x+.5+a,z+.5+b))continue;
 // kenara .03 ile .33 arası uzaklıkta dur, gövden boşluğa taşsın
 const k=.5-(.03+rnd()*.3),yan=(rnd()-.5)*.8,X=x+.5+a*k+(a?0:yan),Z=z+.5+b*k+(b?0:yan);n++;let enIyi=0;
 for(let i=0;i<8;i++){p.x=X;p.z=Z;p.y=W.hAt(X,Z);const y=i*Math.PI/4;for(let j=0;j<24;j++){G.move(p,Math.sin(y)*.072,Math.cos(y)*.072);if(bos(p.x,p.z)){dustu++;break;}}enIyi=Math.max(enIyi,Math.hypot(p.x-X,p.z-Z));}
 if(enIyi<.8){kilit++;if(ornek.length<6)ornek.push(X.toFixed(2)+','+Z.toFixed(2)+' '+enIyi.toFixed(2));}}}
console.log('denenen kenar',n,'kilitlenen',kilit,'yürürken düşen',dustu);ok(n>300,'kenar az '+n);ok(!kilit,'kilitlenen yerler '+ornek.join(' | '));ok(!dustu,'yürürken düşüldü');
console.log(kotu?kotu+' sorun':'kenar tamam');process.exit(kotu?1:0);
