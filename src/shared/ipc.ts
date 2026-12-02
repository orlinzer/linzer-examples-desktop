export const IPC_CHANNELS = {
  GET_RUNTIME_INFO: "app:getRuntimeInfo",
} as const;

export interface RuntimeInfo {
  appName: string;
  platform: string;
  electron: string;
  chrome: string;
  node: string;
}

export interface DesktopApi {
  getRuntimeInfo: () => Promise<RuntimeInfo>;
}

export function formatRuntimeSummary(info: RuntimeInfo): string {
  return `${info.appName} (${info.platform}) · Electron ${info.electron} · Node ${info.node}`;
}
