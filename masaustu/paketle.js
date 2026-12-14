'use strict';
// exe klasörünü oluşturur: dist/SELENOTOMY-win32-x64/SELENOTOMY.exe
(async () => {
  const { packager } = await import('@electron/packager'), path = require('path'), kok = path.join(__dirname, '..');
  const [p] = await packager({ dir: kok, out: path.join(kok, 'dist'), name: 'SELENOTOMY', executableName: 'SELENOTOMY', platform: 'win32', arch: 'x64', overwrite: true, asar: true, icon: path.join(__dirname, 'simge.ico'), ignore: [/^\/test($|\/)/, /^\/node_modules($|\/)/, /^\/package-lock\.json$/, /^\/dist($|\/)/, /^\/\.git/, /^\/\.claude($|\/)/, /^\/README\.md$/, /^\/masaustu\/(paketle|simge)\.js$/], win32metadata: { FileDescription: 'SELENOTOMY', ProductName: 'SELENOTOMY' } });
  console.log('hazır: ' + p);
})().catch(e => { console.error(e); process.exit(1); });
