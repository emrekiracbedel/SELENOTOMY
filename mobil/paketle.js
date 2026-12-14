'use strict';
// telefona kurulabilen deneme paketini üretir: indir/SELENOTOMY-android.apk. Android SDK yeri: android/local.properties ya da ANDROID_HOME
const { execFileSync: calis } = require('child_process'), fs = require('fs'), path = require('path'), A = path.join(__dirname, 'android'), win = process.platform === 'win32', o = { cwd: __dirname, stdio: 'inherit', shell: win };
require('./kopyala.js'); calis('npx', ['cap', 'sync', 'android'], o); calis(win ? '.\\gradlew.bat' : './gradlew', ['assembleDebug', '--console=plain', '-q'], { ...o, cwd: A });
const h = path.join(__dirname, '..', 'indir', 'SELENOTOMY-android.apk'); fs.mkdirSync(path.dirname(h), { recursive: true }); fs.copyFileSync(path.join(A, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk'), h); console.log('hazır: ' + h + ' (' + (fs.statSync(h).size / 1e6).toFixed(1) + ' MB)');
