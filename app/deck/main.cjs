// Shows the game in one full-screen window. Nothing here goes online.
const { app, BrowserWindow, ipcMain, session, Menu } = require('electron');
const path = require('node:path');
const { existsSync, mkdirSync } = require('node:fs');

app.setName('icebound');                                                  // names the save folder: ~/.config/icebound
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
for (const s of ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability']) app.commandLine.appendSwitch(s);   // keep Chromium itself offline too
if (!app.requestSingleInstanceLock()) app.quit();

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  session.defaultSession.webRequest.onBeforeRequest((d, go) => go({ cancel: !/^(file|data|blob|devtools):/.test(d.url) }));
  session.defaultSession.setPermissionRequestHandler((_, what, go) => go(what === 'clipboard-sanitized-write'));
  const win = new BrowserWindow({
    width: 1280, height: 800, fullscreen: !process.argv.includes('--window'), backgroundColor: '#0c1826', title: 'North Country: Icebound', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, backgroundThrottling: true, spellcheck: false }
  });
  // The log as a text file. It goes straight to Downloads, because a file window is hard to use from a controller.
  session.defaultSession.on('will-download', (_, item) => {
    const { name, ext } = path.parse(path.basename(item.getFilename())); let dir = app.getPath('downloads');
    if (dir === app.getPath('home')) mkdirSync(dir = path.join(dir, 'Downloads'), { recursive: true });   // Linux names no folder for downloads
    let to = path.join(dir, name + ext);
    for (let n = 2; existsSync(to); n++) to = path.join(dir, `${name}-${n}${ext}`);
    item.setSavePath(to);
    item.once('done', (_, state) => win.webContents.executeJavaScript(`window.__game?.textSaved(${state === 'completed'}, ${JSON.stringify(path.basename(to))})`).catch(() => {}));
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') win.setFullScreen(!win.isFullScreen()); });
  win.loadFile(path.join(__dirname, 'icebound.html'));
  app.on('second-instance', () => win.focus());
});
ipcMain.on('quit', () => app.quit());
app.on('window-all-closed', () => app.quit());
