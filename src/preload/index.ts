import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import { IPC_CHANNELS, type DesktopApi, type MenuAction } from "../shared/ipc";

const desktopApi: DesktopApi = {
  getRuntimeInfo: () => ipcRenderer.invoke(IPC_CHANNELS.GET_RUNTIME_INFO),
  listSnippets: () => ipcRenderer.invoke(IPC_CHANNELS.LIST_SNIPPETS),
  createSnippet: (input) => ipcRenderer.invoke(IPC_CHANNELS.CREATE_SNIPPET, input),
  updateSnippet: (id, input) => ipcRenderer.invoke(IPC_CHANNELS.UPDATE_SNIPPET, id, input),
  deleteSnippet: (id) => ipcRenderer.invoke(IPC_CHANNELS.DELETE_SNIPPET, id),
  toggleFavorite: (id) => ipcRenderer.invoke(IPC_CHANNELS.TOGGLE_FAVORITE, id),
  copySnippet: (id) => ipcRenderer.invoke(IPC_CHANNELS.COPY_SNIPPET, id),
  exportJson: () => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_JSON),
  importJson: () => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_JSON),
  resetDemo: () => ipcRenderer.invoke(IPC_CHANNELS.RESET_DEMO),
  onMenuAction: (listener) => {
    const handler = (_event: IpcRendererEvent, action: MenuAction) => {
      listener(action);
    };
    ipcRenderer.on(IPC_CHANNELS.MENU_ACTION, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.MENU_ACTION, handler);
    };
  },
};

contextBridge.exposeInMainWorld("desktopApi", desktopApi);
