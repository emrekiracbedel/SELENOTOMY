'use strict';
// exe klasörünü (dist/SELENOTOMY-win32-x64) ve oyuncuya verilecek zip'i (indir/SELENOTOMY-windows.zip) oluşturur
(async () => {
  const { packager } = await import('@electron/packager'), path = require('path'), kok = path.join(__dirname, '..');
  const [p] = await packager({ dir: kok, out: path.join(kok, 'dist'), name: 'SELENOTOMY', executableName: 'SELENOTOMY', platform: 'win32', arch: 'x64', overwrite: true, asar: true, icon: path.join(__dirname, 'simge.ico'), ignore: [/^\/test($|\/)/, /^\/node_modules($|\/)/, /^\/indir($|\/)/, /^\/mobil($|\/)/, /^\/package-lock\.json$/, /^\/dist($|\/)/, /^\/\./, /^\/(README|GELISTIRME)\.md$/, /^\/masaustu\/(paketle|simge)\.js$/, /^\/web\/paylas\.jpg$/], win32metadata: { FileDescription: 'SELENOTOMY', ProductName: 'SELENOTOMY' } });
  const z = path.join(kok, 'indir', 'SELENOTOMY-windows.zip'); require('fs').mkdirSync(path.dirname(z), { recursive: true });
  require('child_process').execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-a', '-c', '-f', z, '-C', path.dirname(p), path.basename(p)]); console.log('hazır: ' + p + '\nhazır: ' + z);
})().catch(e => { console.error(e); process.exit(1); });
