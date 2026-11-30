import { contextBridge, ipcRenderer } from 'electron';
import type {
  AppConfig,
  BinaryProgressEvent,
  DownloadProgressEvent,
  DownloadStartRequest,
  YuklaUzAPI,
} from './shared/types';

const api: YuklaUzAPI = {
  binaries: {
    check: () => ipcRenderer.invoke('binaries:check'),
    installAll: () => ipcRenderer.invoke('binaries:installAll'),
    updateYtDlp: () => ipcRenderer.invoke('binaries:updateYtDlp'),
    onProgress: (cb: (event: BinaryProgressEvent) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, payload: BinaryProgressEvent) => cb(payload);
      ipcRenderer.on('binaries:progress', handler);
      return () => ipcRenderer.removeListener('binaries:progress', handler);
    },
  },
  video: {
    inspectUrl: (url: string) => ipcRenderer.invoke('video:inspectUrl', url),
    startQueue: (items: DownloadStartRequest[]) => ipcRenderer.invoke('video:startQueue', items),
    cancelItem: (queueId: string) => ipcRenderer.invoke('video:cancelItem', queueId),
    cancelAll: () => ipcRenderer.invoke('video:cancelAll'),
    onProgress: (cb: (event: DownloadProgressEvent) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, payload: DownloadProgressEvent) => cb(payload);
      ipcRenderer.on('video:progress', handler);
      return () => ipcRenderer.removeListener('video:progress', handler);
    },
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: (partial: Partial<AppConfig>) => ipcRenderer.invoke('settings:set', partial),
    pickFolder: () => ipcRenderer.invoke('settings:pickFolder'),
    openFolder: (folderPath: string) => ipcRenderer.invoke('settings:openFolder', folderPath),
    showInFolder: (filePath: string) => ipcRenderer.invoke('settings:showInFolder', filePath),
  },
  system: {
    getIsDark: () => ipcRenderer.invoke('system:getIsDark'),
    onThemeChange: (cb: (isDark: boolean) => void) => {
      const handler = (_e: Electron.IpcRendererEvent, isDark: boolean) => cb(isDark);
      ipcRenderer.on('system:themeChanged', handler);
      return () => ipcRenderer.removeListener('system:themeChanged', handler);
    },
    openExternal: (url: string) => ipcRenderer.invoke('system:openExternal', url),
    readClipboard: () => ipcRenderer.invoke('system:readClipboard'),
    getAppVersion: () => ipcRenderer.invoke('system:getAppVersion'),
  },
};

contextBridge.exposeInMainWorld('yuklaUz', api);
