// iki dil: oyundaki her Türkçe metnin İngilizcesi var mı, değerler yerinde mi, sözlükte boşa duran satır var mı
const fs=require('fs'),path=require('path'),d=path.join(__dirname,'..','js');let hata=0;const de=m=>{hata++;console.log('HATA '+m);};
const {EN}=new Function(fs.readFileSync(path.join(d,'00-dil.js'),'utf8')+';return Dil;')();
// kaynaktaki bütün metin sabitlerini çıkar (şablonların içindekiler dahil)
const metin=s=>{const out=[];let i=0,prev='\n';const n=s.length,lit=q=>{let b='';i++;while(i<n&&s[i]!==q){if(s[i]==='\\'){b+=s[i+1];i+=2;continue;}if(q==='`'&&s[i]==='$'&&s[i+1]==='{'){b+='\u0001';i+=2;let k=1;while(i<n&&k){const c=s[i];if(c==="'"||c==='"'||c==='`'){lit(c);continue;}if(c==='{')k++;if(c==='}')k--;i++;}continue;}b+=s[i++];}i++;out.push(b);};
  while(i<n){const c=s[i];if(c==='/'&&s[i+1]==='/'){while(i<n&&s[i]!=='\n')i++;continue;}if(c==='/'&&s[i+1]==='*'){i=s.indexOf('*/',i)+2;continue;}if(c==='/'&&/[=(,:;!&|?{}\[\n]/.test(prev)){i++;let cl=false;while(i<n&&(s[i]!=='/'||cl)){if(s[i]==='\\')i++;else if(s[i]==='[')cl=true;else if(s[i]===']')cl=false;i++;}i++;prev='/';continue;}if(c==="'"||c==='"'||c==='`'){lit(c);prev='x';continue;}if(!/\s/.test(c))prev=c;i++;}return out;};
const TR=/[çğışöüÇĞİŞÖÜâ]/,SERBEST=new Set(['Türkçe']),var_=new Set();
for(const f of fs.readdirSync(d).filter(f=>f!=='00-dil.js'))for(const b of metin(fs.readFileSync(path.join(d,f),'utf8'))){var_.add(b);if(TR.test(b)&&EN[b]===undefined&&!SERBEST.has(b)&&!/precision highp|uniform /.test(b))de(f+': "'+b.slice(0,90).replace(/\n/g,'⏎')+'"');}
const html=fs.readFileSync(path.join(d,'..','index.html'),'utf8');for(const m of html.matchAll(/data-dil>([^<]*)</g)){var_.add(m[1]);if(!EN[m[1]])de('index.html: '+m[1]);}
for(const k in EN){const v=EN[k],y=s=>[...new Set([...s.matchAll(/\{(\d)/g)].map(m=>m[1]))].sort().join();if(!v)de('boş çeviri: '+k);if(y(k)!==y(v))de('değerler uymuyor: '+k+' → '+v);if(TR.test(v))de('İngilizcede Türkçe harf: '+v);if(EN[v]!==undefined&&EN[v]!==v)de('iki kere çevrilir: '+k+' → '+v+' → '+EN[v]);if(!var_.has(k))de('kullanılmıyor: '+k);}
console.log(Object.keys(EN).length+' metin, '+hata+' hata');process.exit(hata?1:0);
