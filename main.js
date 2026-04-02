const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const sp      = require('./modules/session-profile');
const APP_KEY = 'ark';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 1050,
    minWidth: 1440,
    minHeight: 1050,
    center: true,
    backgroundColor: '#0a0f1e',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  global.sp = sp;
  mainWindow.loadFile('index.html');
}

ipcMain.handle('sp-boot', async () => {
  const { online, profiles } = await sp.syncProfiles(APP_KEY);
  const session = sp.readSession();
  return { online, profiles, session };
});

ipcMain.handle('sp-write-session', (_e, profile, durationChoice) => {
  return sp.writeSession(profile, durationChoice, APP_KEY);
});

ipcMain.handle('sp-load-settings', (_e, profileId) => {
  return sp.loadAppSettings(profileId, APP_KEY);
});

ipcMain.handle('sp-save-settings', (_e, profileId, settings) => {
  return sp.saveAppSettings(profileId, APP_KEY, settings);
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ─── File picker ───────────────────────────────────────────────
ipcMain.handle('pick-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});

// ─── Analyse dossier ───────────────────────────────────────────
ipcMain.handle('analyse-folder', async (event, folderPath) => {
  const { analyseFolder } = require('./modules/analyser');
  return await analyseFolder(folderPath);
});

// ─── Monday — liste projets Livré ──────────────────────────────
ipcMain.handle('monday-get-projects', async (event, apiKey) => {
  const { getProjectsLivres } = require('./modules/monday');
  return await getProjectsLivres(apiKey);
});

// ─── Lancer archivage ─────────────────────────────────────────
ipcMain.handle('start-archive', async (event, opts) => {
  const { runArchive } = require('./modules/archiver');
  return await runArchive(opts, (progress) => {
    mainWindow.webContents.send('archive-progress', progress);
  });
});

// ─── Monday — écrire ARCHIVÉ ──────────────────────────────────
ipcMain.handle('monday-set-archive', async (event, { apiKey, itemId }) => {
  const { setArchived } = require('./modules/monday');
  return await setArchived(apiKey, itemId);
});
