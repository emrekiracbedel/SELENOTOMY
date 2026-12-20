// dünya bağlantı testi: node test/world.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance});vm.runInContext(['01-math.js','03-world.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n')+';this.World=World;this.VOID=VOID',ctx);
const W=ctx.World.build(),N=W.N;
function flood(open){const seen=new Uint8Array(N*N),q=[[Math.floor(W.start.x),Math.floor(W.start.z)]];seen[W.I(...q[0])]=1;while(q.length){const[x,z]=q.pop(),h=W.hAt(x,z);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b;if(W.solid(X,Z))continue;const H=W.hAt(X,Z);if(H<=-99||Math.abs(H-h)>.6)continue;const i=W.I(X,Z);if(!seen[i]){seen[i]=1;q.push([X,Z]);}}}return seen;}
const rep=(lab,s)=>{const r=(x,z)=>s[W.I(Math.floor(x),Math.floor(z))]?'+':'-';console.log(lab,'kor:',W.kors.map(k=>k.id+r(k.x,k.z)).join(' '),'| boss:',W.arenas.map(a=>a.id+r(a.cx,a.cz)).join(' '));return r;};
console.log('parça',W.inst.length,'eşya',W.props.length,'ışık',W.lights.length,'mob',W.spawns.length);
console.log('kapılar',W.gates.map(g=>g.id+':'+g.cells.length).join(' '));
rep('kapalı',flood());
for(const g of W.gates)if(g.kind==='fog'&&!g.id.startsWith('son'))W.openGate(g);rep('sisler açık',flood());
for(const g of W.gates)W.openGate(g);const r=rep('hepsi açık',flood());
W.props.filter(p=>p.gateCells).forEach(p=>W.cutGate(p));const s2=flood(),r2=(x,z)=>s2[W.I(Math.floor(x),Math.floor(z))];
const bad=[];for(const s of W.spawns)if(!r2(s.x,s.z))bad.push('mob '+s.t+' '+s.x+','+s.z);for(const s of W.items)if(!r2(s.x,s.z))bad.push('item '+s.id+' '+s.x+','+s.z);for(const s of W.npcs)if(!r2(s.x,s.z))bad.push('npc '+s.id);
console.log('ulaşılamayan:',bad.length?bad:'yok');
const yakin=[];for(const k of W.kors)for(const s of W.spawns){const m=Math.hypot(s.x-k.x,s.z-k.z);if(!s.calm&&m<12.5)yakin.push(k.id+' '+s.t+' '+m.toFixed(1));}console.log('Kor\'a çok yakın düşman:',yakin.length?yakin:'yok');// her düşmanın yanında en az 4.4 birim çapında boş yer olmalı: yuvarlanacak, çevresinde dönecek kadar
const bos=(x,z,r)=>{for(const k of [0,.5,1])for(let i=0;i<16;i++){const X=x+Math.sin(i*Math.PI/8)*r*k,Z=z+Math.cos(i*Math.PI/8)*r*k;if(W.solid(X,Z)||W.hAt(X,Z)<=-99)return false;}return true;};const dar=W.spawns.filter(s=>{for(let a=-2;a<=2;a+=.5)for(let b=-2;b<=2;b+=.5)if(bos(s.x+a,s.z+b,2.2))return false;return true;}).map(s=>s.t+' '+s.x+','+s.z);console.log('dar yerde düşman:',dar.length?dar:'yok');if(bad.length||yakin.length||dar.length)process.exitCode=1;
if(process.argv[2]==='map'){for(let z=0;z<N;z+=3){let l='';for(let x=30;x<222;x+=2){const i=W.I(x,z);l+=W.H[i]<=-99?' ':W.S[i]?'#':W.B[i]?'+':s2[i]?'.':'?';}if(l.trim())console.log(l);}}
