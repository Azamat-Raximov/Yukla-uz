import { app, BrowserWindow, clipboard, dialog, ipcMain, nativeTheme, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { checkBinaries, installAllBinaries, updateYtDlp } from './binaries/manager';
import { inspectUrl } from './downloader/inspector';
import { DownloadQueueManager } from './downloader/queue';
import type { AppConfig, DownloadStartRequest } from './shared/types';
import { loadConfig, updateConfig } from './store/config';
import { ensureDirSync } from './utils/fsSafe';

// Always follow Windows system appearance automatically
nativeTheme.themeSource = 'system';

let mainWindow: BrowserWindow | null = null;
let queueManager: DownloadQueueManager | null = null;

function resolveIconPath(): string {
  const devIcon = path.join(__dirname, '..', 'assets', 'icon.png');
  if (fs.existsSync(devIcon)) return devIcon;
  return path.join(process.resourcesPath, 'assets', 'icon.png');
}

function createWindow(): void {
  const isDark = nativeTheme.shouldUseDarkColors;

  mainWindow = new BrowserWindow({
    width: 940,
    height: 670,
    minWidth: 780,
    minHeight: 560,
    title: 'Yukla Uz',
    icon: resolveIconPath(),
    autoHideMenuBar: true,
    backgroundColor: isDark ? '#181A1D' : '#FFFFFF',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers(): void {
  const cfg = loadConfig();
  queueManager = new DownloadQueueManager(
    (event) => {
      mainWindow?.webContents.send('video:progress', event);
    },
    () => Boolean(mainWindow?.isFocused()),
  );
  queueManager.setMaxConcurrent(cfg.maxConcurrent);

  ipcMain.handle('binaries:check', async () => checkBinaries());

  ipcMain.handle('binaries:installAll', async () => {
    const result = await installAllBinaries((ev) => {
      mainWindow?.webContents.send('binaries:progress', ev);
    });
    if (result.ok) {
      updateConfig({ setupCompleted: true });
    }
    return result;
  });

  ipcMain.handle('binaries:updateYtDlp', async () => updateYtDlp());

  ipcMain.handle('video:inspectUrl', async (_e, url: string) => inspectUrl(url));

  ipcMain.handle('video:startQueue', async (_e, items: DownloadStartRequest[]) => {
    const currentCfg = loadConfig();
    queueManager?.setMaxConcurrent(currentCfg.maxConcurrent);
    queueManager?.enqueue(items);
    return { ok: true };
  });

  ipcMain.handle('video:cancelItem', async (_e, queueId: string) => {
    queueManager?.cancel(queueId);
  });

  ipcMain.handle('video:cancelAll', async () => {
    queueManager?.cancelAll();
  });

  ipcMain.handle('settings:get', async () => loadConfig());

  ipcMain.handle('settings:set', async (_e, partial: Partial<AppConfig>) => {
    const updated = updateConfig(partial);
    queueManager?.setMaxConcurrent(updated.maxConcurrent);
    return updated;
  });

  ipcMain.handle('settings:pickFolder', async () => {
    if (!mainWindow) return null;
    const current = loadConfig();
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Yuklab olish papkasini tanlang',
      defaultPath: current.downloadDir,
      properties: ['openDirectory', 'createDirectory'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const chosen = res.filePaths[0];
    updateConfig({ downloadDir: chosen });
    return chosen;
  });

  ipcMain.handle('settings:openFolder', async (_e, folderPath: string) => {
    ensureDirSync(folderPath);
    await shell.openPath(folderPath);
  });

  ipcMain.handle('settings:showInFolder', async (_e, filePath: string) => {
    if (fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath);
    } else {
      const dir = path.dirname(filePath);
      ensureDirSync(dir);
      await shell.openPath(dir);
    }
  });

  ipcMain.handle('system:getIsDark', async () => nativeTheme.shouldUseDarkColors);

  ipcMain.handle('system:openExternal', async (_e, url: string) => {
    if (/^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
    }
  });

  ipcMain.handle('system:readClipboard', async () => clipboard.readText());

  ipcMain.handle('system:getAppVersion', async () => app.getVersion());
}

app.setAppUserModelId('uz.yuklauz.app');

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  nativeTheme.on('updated', () => {
    const isDark = nativeTheme.shouldUseDarkColors;
    mainWindow?.setBackgroundColor(isDark ? '#181A1D' : '#FFFFFF');
    mainWindow?.webContents.send('system:themeChanged', isDark);
  });
});

app.on('before-quit', () => {
  queueManager?.shutdown();
});

app.on('window-all-closed', () => {
  queueManager?.shutdown();
  app.quit();
});
