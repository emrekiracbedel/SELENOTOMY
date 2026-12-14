// gizli oda için uygun duvarlar: kuzey yüzü (K: kapı z, önü z+1) ve batı yüzü (B: kapı x, önü x+1)
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js');
const ctx=vm.createContext({console,Math,performance});vm.runInContext(['01-math.js','03-world.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n')+';this.World=World;',ctx);
const W=ctx.World.build(),wk=(x,z)=>W.hAt(x,z)>-99&&!W.solid(x,z),sd=(x,z)=>W.S[W.I(x,z)]>0,vd=(x,z)=>W.hAt(x,z)<=-99;
const out={};for(let z=10;z<225;z++)for(let x=10;x<225;x++){if(!sd(x,z))continue;
 const t=(nm,fx,fz)=>{if(!wk(x+fx,z+fz)||!wk(x+fx*2,z+fz*2))return;let ok=1;for(let k=1;k<=4;k++)for(let a=-2;a<=2;a++){const X=x-fx*k+(fz?a:0),Z=z-fz*k+(fx?a:0);if(wk(X,Z))ok=0;}if(!ok)return;const zn=W.zoneAt(x+fx,z+fz),key=zn+nm+(fz?z:x);(out[key]=out[key]||[]).push([fz?x:z,W.S[W.I(x,z)]]);};t('K',0,1);t('B',1,0);}
for(const k of Object.keys(out).sort())console.log('diyar '+k[0],k[1]==='K'?'kuzey duvarı z='+k.slice(2)+' x:':'batı duvarı x='+k.slice(2)+' z:',out[k].map(c=>c[0]+'('+c[1]+')').join(' '));
