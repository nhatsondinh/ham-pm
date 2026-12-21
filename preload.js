const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('HAM_PM_DESKTOP', {
  version: '1.0.0',
  platform: process.platform
});
