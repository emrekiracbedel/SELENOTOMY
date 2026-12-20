// tuş atama: çakışınca yer değişir mi, hiçbir tuş iki işe bakmaz mı, bozuk kayıt oyunu bozar mı? node test/tus.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const d=path.join(__dirname,'..','js'),ctx=vm.createContext({console,Math});
vm.runInContext(['00-dil.js','10e-atama.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/^'use strict';/,'')).join('\n')+';Object.assign(this,{Atama,Dil});',ctx);const {Atama:A,Dil}=ctx;let hata=0;
const ok=(ad,q)=>{if(!q)hata++;console.log((q?'ok   ':'HATA ')+ad);},tek=()=>{const K=Object.values(A.k).flat().filter(Boolean),P=Object.values(A.p);return new Set(K).size===K.length&&new Set(P).size===P.length&&P.every(i=>i>=0&&i<16);},kopya=()=>JSON.parse(JSON.stringify({k:A.k,p:A.p}));
ok('baştaki tuşlar çakışmıyor',tek()&&!A.degisik()&&A.yaz()===undefined);
A.ata('roll',0,'KeyZ');ok('boş tuş atanır',A.ne('KeyZ')==='roll'&&A.ne('Space')===null&&A.degisik());
let r=A.ata('heal',0,'KeyF');ok('dolu tuş yer değiştirir',A.ne('KeyF')==='heal'&&A.ne('KeyR')==='use'&&r.o==='use'&&r.hal==='yer'&&tek());
r=A.ata('roll',1,'KeyJ');ok('ikinci tuşunu kaybeden işin birincisi kalır',r.o==='light'&&r.hal==='eksik'&&A.k.light[0]==='Mouse0'&&tek());
r=A.ata('roll',1,'Mouse0');ok('yer değiştirince iş tuşsuz kalmaz',r.hal==='yer'&&A.k.light[0]==='KeyJ'&&tek());
A.sifirla();r=A.ata('heal',1,'KeyG');ok('tek tuşu gidince tuşsuz kaldığı söylenir',r.o==='item'&&r.hal==='tussuz'&&A.yazi('item')==='–');
A.sifirla();r=A.ata('light',1,'Mouse0');ok('kendi iki tuşu yer değiştirir',r===null&&A.k.light.join()==='KeyJ,Mouse0'&&tek());
A.sifirla();r=A.ataP('roll',0);ok('gamepad yer değiştirir',A.p.roll===0&&A.p.act===1&&r.o==='act'&&tek());A.ataP('heal',6);ok('boştaki gamepad tuşu',A.p.heal===6&&A.neP(2)===null&&tek());
ok('yasak tuşlar',['Escape','F5','F11','F12','MetaLeft','AltRight','','ControlLeft'].every(c=>!A.olur(c))&&['KeyA','Mouse4','F1','AltLeft','Numpad0'].every(A.olur));A.ctrl=true;ok('Ctrl yalnız izin verilince',A.olur('ControlLeft'));A.ctrl=false;
// rastgele binlerce atama, sonra kaydet ve geri oku
const TUS=['KeyA','KeyB','KeyC','KeyD','KeyE','KeyF','KeyQ','KeyR','KeyW','KeyS','Space','Tab','Mouse0','Mouse1','Mouse2','ShiftLeft','ArrowUp','Digit1','KeyP'];let s=7;const rs=n=>(s=s*16807%2147483647)%n;let iyi=true;A.sifirla();
for(let i=0;i<5000&&iyi;i++){const L=A.L.filter(q=>q.k),q=L[rs(L.length)],y=q.sk?1:rs(2);A.ata(q.id,y,TUS[rs(TUS.length)]);const P=Object.keys(A.p);A.ataP(P[rs(P.length)],rs(16));iyi=tek()&&A.L.every(q=>!q.sk||!q.k||A.k[q.id][0]===null);}ok('5000 rastgele atamada çakışma yok',iyi);
const once=JSON.stringify(kopya());A.oku(JSON.parse(JSON.stringify(A.yaz())));ok('kaydedilen aynen geri gelir',JSON.stringify(kopya())===once);
for(const b of [null,5,'x',{},{k:5,p:[]},{k:{roll:'KeyZ',heal:[1,{}],light:['Escape','KeyW']},p:{roll:99,act:5,light:5,heavy:-1,use:'a'}},{k:{roll:['KeyR','KeyR'],heal:['KeyR',null]}}]){A.oku(b);ok('bozuk kayıt: '+JSON.stringify(b).slice(0,50),tek()&&Object.keys(A.p).length===15&&Object.values(A.k).every(v=>v.length===2&&v.every(c=>c===null||typeof c==='string')));}
A.oku({k:{...Object.fromEntries(A.L.filter(q=>q.k).map(q=>[q.id,q.k])),roll:['KeyZ',null]},p:{}});ok('eksik gamepad kaydı baştakine döner',A.p.roll===1&&A.k.roll[0]==='KeyZ'&&A.k.light[0]==='Mouse0');
A.sifirla();ok('adlar',A.yazi('roll')==='Boşluk'&&A.yazi('act')==='E'&&A.yazi('bag')==='I'&&A.ad('Digit1')==='1'&&A.ad('Numpad5')==='Num 5');Dil.en=true;ok('İngilizce adlar',A.yazi('roll')==='Space'&&A.ad('Mouse2')==='Right click');Dil.en=false;
A.ogren('Quote','i');A.ogren('KeyI','ı');ok('Türkçe klavye harfleri',A.ad('Quote')==='İ'&&A.ad('KeyI')==='I');A.duzen(new Map([['KeyE','ğ'],['Space',' ']]));ok('klavye düzeni',A.ad('KeyE')==='Ğ'&&A.ad('Space')==='Boşluk');
console.log(hata?hata+' hata':'hepsi tamam');process.exit(hata?1:0);
