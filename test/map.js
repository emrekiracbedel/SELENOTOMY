// harita penceresi: node test/map.js x0 z0 x1 z1
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance});vm.runInContext(['01-math.js','03-world.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n')+';this.World=World;',ctx);
const W=ctx.World.build();if(process.argv[6]&&W.secrets)W.secrets.forEach(s=>W.openSecret(s));const [x0,z0,x1,z1]=process.argv.slice(2).map(Number);
const M=new Map();const put=(x,z,c)=>M.set(Math.floor(x)+','+Math.floor(z),c);
W.props.filter(p=>!p.soft).forEach(p=>put(p.x,p.z,({lamp:'L',leaf:'t',pine:'t',bonetree:'T',tree:'T',column:'O',statue:'S',wall:'W',chest:'C',fake:'F',seal:'E',bell:'B',idol:'D'})[p.kind]||'p'));W.spawns.forEach(p=>put(p.x,p.z,'m'));W.items.forEach(p=>put(p.x,p.z,'i'));W.kors.forEach(p=>put(p.x,p.z,'K'));W.npcs.forEach(p=>put(p.x,p.z,'N'));
let h='      ';for(let x=x0;x<=x1;x++)h+=x%10===0?String(x/10%10|0):' ';console.log(h);h='      ';for(let x=x0;x<=x1;x++)h+=x%10;console.log(h);
for(let z=z0;z<=z1;z++){let l=String(z).padStart(4)+'  ';for(let x=x0;x<=x1;x++){const i=W.I(x,z);l+=W.H[i]<=-99?' ':W.S[i]?(W.S[i]>=4?'#':W.S[i]>=2?'%':':'):M.get(x+','+z)||(W.B[i]?'+':W.T[i]===5?'~':W.T[i]===15?',':'.');}console.log(l);}
