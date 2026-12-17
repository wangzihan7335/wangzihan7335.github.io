/**
 * 桌面悬浮窗预加载脚本：
 * - 把主进程准备的数据快照注入为 __SHIJIE_IDE_BOOT__
 * - 暴露与 VS Code 扩展一致的 shijieDesktop 桥接，让现有 Web 前端直接复用
 */
const { contextBridge, ipcRenderer } = require('electron');

let boot = { data: null, profile: null };
try {
  boot = ipcRenderer.sendSync('shijie:get-boot') || boot;
} catch {
  boot = { data: null, profile: null };
}

contextBridge.exposeInMainWorld('__SHIJIE_IDE_BOOT__', boot);

contextBridge.exposeInMainWorld('shijieDesktop', {
  postMessage: (message) => ipcRenderer.send('shijie:webview-message', message),
  onMessage: (handler) => {
    if (typeof handler !== 'function') return () => {};
    const listener = (_event, message) => handler(message);
    ipcRenderer.on('shijie:host-message', listener);
    return () => ipcRenderer.removeListener('shijie:host-message', listener);
  },
  windowAction: (action) => ipcRenderer.send('shijie:window-action', action),
  getWindowState: () => ipcRenderer.invoke('shijie:window-state'),
  onWindowState: (handler) => {
    if (typeof handler !== 'function') return () => {};
    const listener = (_event, state) => handler(state);
    ipcRenderer.on('shijie:window-state-changed', listener);
    return () => ipcRenderer.removeListener('shijie:window-state-changed', listener);
  },
  importClipboard: () => ipcRenderer.invoke('shijie:clipboard-import'),
});
