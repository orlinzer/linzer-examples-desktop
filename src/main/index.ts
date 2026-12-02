import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu } from "electron";
import { IPC_CHANNELS, type IpcResult, type RuntimeInfo } from "../shared/ipc";
import type {
  CreateSnippetInput,
  ExportSnippetsResult,
  ImportSnippetsResult,
  Snippet,
  UpdateSnippetInput,
} from "../shared/types";
import { buildApplicationMenu } from "./menu";
import { JsonFileSnippetRepository, type SnippetRepository } from "./snippet-store";

function getRuntimeInfo(): RuntimeInfo {
  return {
    appName: app.getName(),
    platform: process.platform,
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  };
}

function registerIpcHandlers(repository: SnippetRepository): void {
  ipcMain.handle(IPC_CHANNELS.GET_RUNTIME_INFO, () => getRuntimeInfo());

  ipcMain.handle(IPC_CHANNELS.LIST_SNIPPETS, () => repository.list());

  ipcMain.handle(
    IPC_CHANNELS.CREATE_SNIPPET,
    (_event, input: CreateSnippetInput): Promise<IpcResult<Snippet>> => repository.create(input)
  );

  ipcMain.handle(
    IPC_CHANNELS.UPDATE_SNIPPET,
    (_event, id: string, input: UpdateSnippetInput): Promise<IpcResult<Snippet>> =>
      repository.update(id, input)
  );

  ipcMain.handle(
    IPC_CHANNELS.DELETE_SNIPPET,
    async (_event, id: string): Promise<IpcResult<{ id: string }>> => {
      const deleted = await repository.delete(id);
      if (!deleted) {
        return { ok: false, error: "Snippet not found." };
      }
      return { ok: true, data: { id } };
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.TOGGLE_FAVORITE,
    async (_event, id: string): Promise<IpcResult<Snippet>> => {
      const updated = await repository.toggleFavorite(id);
      if (!updated) {
        return { ok: false, error: "Snippet not found." };
      }
      return { ok: true, data: updated };
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.COPY_SNIPPET,
    async (_event, id: string): Promise<IpcResult<Snippet>> => {
      const existing = await repository.get(id);
      if (!existing) {
        return { ok: false, error: "Snippet not found." };
      }
      clipboard.writeText(existing.code);
      const updated = await repository.recordCopy(id);
      return { ok: true, data: updated ?? existing };
    }
  );

  ipcMain.handle(IPC_CHANNELS.EXPORT_JSON, async (): Promise<ExportSnippetsResult> => {
    const snippets = await repository.list();
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: "Export Snippets Backup",
      defaultPath: "linzer-snippets-backup.json",
      filters: [{ name: "JSON Files", extensions: ["json"] }],
    });

    if (canceled || !filePath) {
      return { canceled: true, count: 0 };
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      snippets,
    };
    await writeFile(filePath, JSON.stringify(payload, null, 2), "utf8");
    return { canceled: false, count: snippets.length, filePath };
  });

  ipcMain.handle(IPC_CHANNELS.IMPORT_JSON, async (): Promise<ImportSnippetsResult> => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: "Import Snippets Backup",
      properties: ["openFile"],
      filters: [{ name: "JSON Files", extensions: ["json"] }],
    });

    const selectedPath = filePaths[0];
    if (canceled || !selectedPath) {
      return { canceled: true, added: 0, skipped: 0 };
    }

    try {
      const raw = await readFile(selectedPath, "utf8");
      const result = await repository.importFromJson(raw);
      if (!result.ok) {
        return {
          canceled: false,
          added: 0,
          skipped: 0,
          filePath: selectedPath,
          error: result.error,
        };
      }
      return {
        canceled: false,
        added: result.added,
        skipped: result.skipped,
        filePath: selectedPath,
      };
    } catch {
      return {
        canceled: false,
        added: 0,
        skipped: 0,
        filePath: selectedPath,
        error: "Unable to read the selected file.",
      };
    }
  });

  ipcMain.handle(IPC_CHANNELS.RESET_DEMO, () => repository.resetDemo());
}

function createMainWindow(): BrowserWindow {
  const mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 820,
    minHeight: 540,
    title: "Developer Snippet & Command Manager",
    backgroundColor: "#020617",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  Menu.setApplicationMenu(buildApplicationMenu(mainWindow));

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(join(__dirname, "../../dist-renderer/index.html"));
  }

  return mainWindow;
}

void app.whenReady().then(() => {
  const storePath = join(app.getPath("userData"), "snippets.json");
  const repository = new JsonFileSnippetRepository(storePath);

  registerIpcHandlers(repository);
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
