'use strict';
// ───────────── masaüstü penceresi: oyunu açar, kayıtları dosyada tutar ─────────────
const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const fs = require('fs'), path = require('path');

// iki ekran kartlı bilgisayarda güçlü olanı iste
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.env.SELENOTOMY_KAYIT) app.setPath('userData', process.env.SELENOTOMY_KAYIT); // denemeler gerçek kayda dokunmasın

const dosya = () => path.join(app.getPath('userData'), 'kayit.json'), yedek = () => dosya() + '.yedek';
const oku = () => { for (const f of [dosya(), yedek()]) try { const o = JSON.parse(fs.readFileSync(f, 'utf8')); if (o && typeof o === 'object') return o; } catch (e) { } return null; };
// önce geçici dosyaya yaz, sonra yerine koy: yazarken elektrik gitse de eski kayıt durur
const yaz = o => { const f = dosya(), g = f + '.yeni'; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(g, JSON.stringify(o)); if (fs.existsSync(f)) fs.copyFileSync(f, yedek()); fs.renameSync(g, f); };

let win = null;
const ac = () => {
  win = new BrowserWindow({ width: 1280, height: 720, minWidth: 960, minHeight: 540, show: false, fullscreen: !process.argv.includes('--pencere'), backgroundColor: '#05070d', title: 'SELENOTOMY', icon: path.join(__dirname, 'simge.ico'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'kopru.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, devTools: !app.isPackaged } });
  win.once('ready-to-show', () => win.show()); win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.loadFile(path.join(__dirname, '..', 'index.html'));
};

ipcMain.on('kayit-oku', e => { e.returnValue = oku(); });
ipcMain.on('kayit-yaz', (e, o) => { try { yaz(o); e.returnValue = true; } catch (q) { e.returnValue = false; } });
ipcMain.on('tam-ekran', (e, ters) => { if (ters && win) win.setFullScreen(!win.isFullScreen()); e.returnValue = !!win && win.isFullScreen(); });
// pencere kapanırken takılırsa oyun ekranda asılı kalmasın: kayıt zaten yazıldı, süre dolunca kesin kapan
const kapan = () => { setTimeout(() => app.exit(0), 1500); if (win) win.close(); else app.quit(); };
ipcMain.on('cik', kapan);

// aynı anda tek pencere: iki oyun aynı kaydı ezmesin
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { Menu.setApplicationMenu(null); ac(); }); app.on('window-all-closed', kapan);
}
