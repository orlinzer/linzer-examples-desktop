import { contextBridge, ipcRenderer } from "electron";
import { IPC_CHANNELS, type DesktopApi, type RuntimeInfo } from "../shared/ipc";

const desktopApi: DesktopApi = {
  getRuntimeInfo: () => ipcRenderer.invoke(IPC_CHANNELS.GET_RUNTIME_INFO) as Promise<RuntimeInfo>,
};

contextBridge.exposeInMainWorld("desktopApi", desktopApi);
