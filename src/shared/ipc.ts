import type {
  CreateSnippetInput,
  ExportSnippetsResult,
  ImportSnippetsResult,
  Snippet,
  UpdateSnippetInput,
} from "./types";

export const IPC_CHANNELS = {
  GET_RUNTIME_INFO: "app:getRuntimeInfo",
  LIST_SNIPPETS: "snippets:list",
  CREATE_SNIPPET: "snippets:create",
  UPDATE_SNIPPET: "snippets:update",
  DELETE_SNIPPET: "snippets:delete",
  TOGGLE_FAVORITE: "snippets:toggleFavorite",
  COPY_SNIPPET: "snippets:copy",
  EXPORT_JSON: "snippets:exportJson",
  IMPORT_JSON: "snippets:importJson",
  RESET_DEMO: "snippets:resetDemo",
  MENU_ACTION: "app:menuAction",
} as const;

export type MenuAction = "new-snippet" | "focus-search" | "import-json" | "export-json";

export interface RuntimeInfo {
  appName: string;
  platform: string;
  electron: string;
  chrome: string;
  node: string;
}

export type IpcResult<T> = { ok: true; data: T } | { ok: false; error: string };

export interface DesktopApi {
  getRuntimeInfo: () => Promise<RuntimeInfo>;
  listSnippets: () => Promise<Snippet[]>;
  createSnippet: (input: CreateSnippetInput) => Promise<IpcResult<Snippet>>;
  updateSnippet: (id: string, input: UpdateSnippetInput) => Promise<IpcResult<Snippet>>;
  deleteSnippet: (id: string) => Promise<IpcResult<{ id: string }>>;
  toggleFavorite: (id: string) => Promise<IpcResult<Snippet>>;
  copySnippet: (id: string) => Promise<IpcResult<Snippet>>;
  exportJson: () => Promise<ExportSnippetsResult>;
  importJson: () => Promise<ImportSnippetsResult>;
  resetDemo: () => Promise<Snippet[]>;
  onMenuAction: (listener: (action: MenuAction) => void) => () => void;
}

export function formatRuntimeSummary(info: RuntimeInfo): string {
  return `${info.appName} (${info.platform}) · Electron ${info.electron} · Node ${info.node}`;
}
