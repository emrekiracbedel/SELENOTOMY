'use strict';
// Mac'te çift tıklayıp açılan, başka hiçbir şey istemeyen Xcode projesi üretir: indir/SELENOTOMY-iphone-proje.zip
const { execFileSync: calis } = require('child_process'), fs = require('fs'), path = require('path'), win = process.platform === 'win32', yol = (...a) => path.join(__dirname, ...a);
require('./kopyala.js'); calis('npx', ['cap', 'copy', 'ios'], { cwd: __dirname, stdio: 'inherit', shell: win });
const ust = yol('mac'), H = path.join(ust, 'SELENOTOMY-iphone'), K = yol('ios', 'App'), C = yol('node_modules', '@capacitor', 'ios'), kopya = (a, b) => fs.cpSync(a, path.join(H, b), { recursive: true });
fs.rmSync(ust, { recursive: true, force: true }); fs.mkdirSync(H, { recursive: true });
kopya(path.join(K, 'App'), 'App'); kopya(path.join(K, 'App.xcodeproj', 'project.pbxproj'), 'SELENOTOMY.xcodeproj/project.pbxproj'); for (const f of ['Package.swift', 'Sources']) kopya(path.join(K, 'CapApp-SPM', f), 'CapApp-SPM/' + f); for (const f of ['Package.swift', 'Sources', 'LICENSE']) kopya(path.join(C, f), 'capacitor-ios/' + f);
const degis = (f, ...r) => { const y = path.join(H, f); let s = fs.readFileSync(y, 'utf8'); for (const [a, b] of r) { if (!a.test(s)) throw Error(f + ' içinde bulunamadı: ' + a); s = s.replace(a, b); } fs.writeFileSync(y, s); };
degis('CapApp-SPM/Package.swift', [/path: "[^"]*"/, 'path: "../capacitor-ios"']);
// deneme kimliği ayrı: ücretsiz Apple hesabı asıl kimliği üstüne alırsa sonra App Store hesabında kullanılamayabiliyor
degis('SELENOTOMY.xcodeproj/project.pbxproj', [/com\.selenotomy\.game/g, 'com.selenotomy.deneme']);
const cj = path.join(H, 'App', 'capacitor.config.json'), c = JSON.parse(fs.readFileSync(cj, 'utf8')); c.packageClassList = c.packageClassList || []; fs.writeFileSync(cj, JSON.stringify(c, null, 2));
const z = yol('..', 'indir', 'SELENOTOMY-iphone-proje.zip'); fs.mkdirSync(path.dirname(z), { recursive: true }); fs.rmSync(z, { force: true });
calis(win ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar', ['-a', '-c', '-f', z, '-C', ust, 'SELENOTOMY-iphone']); console.log('hazır: ' + path.basename(z) + ' (' + (fs.statSync(z).size / 1e6).toFixed(1) + ' MB)');
