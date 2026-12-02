import { Menu, type BrowserWindow, type MenuItemConstructorOptions } from "electron";
import { IPC_CHANNELS, type MenuAction } from "../shared/ipc";

function sendMenuAction(window: BrowserWindow, action: MenuAction): void {
  if (!window.isDestroyed()) {
    window.webContents.send(IPC_CHANNELS.MENU_ACTION, action);
  }
}

export function buildApplicationMenu(window: BrowserWindow): Menu {
  const isMac = process.platform === "darwin";

  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? ([{ role: "appMenu" }] as MenuItemConstructorOptions[]) : []),
    {
      label: "File",
      submenu: [
        {
          label: "New Snippet",
          accelerator: "CmdOrCtrl+N",
          click: () => sendMenuAction(window, "new-snippet"),
        },
        {
          label: "Search Snippets",
          accelerator: "CmdOrCtrl+K",
          click: () => sendMenuAction(window, "focus-search"),
        },
        { type: "separator" },
        {
          label: "Import JSON...",
          accelerator: "CmdOrCtrl+I",
          click: () => sendMenuAction(window, "import-json"),
        },
        {
          label: "Export JSON...",
          accelerator: "CmdOrCtrl+E",
          click: () => sendMenuAction(window, "export-json"),
        },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    { role: "editMenu" },
    { role: "viewMenu" },
  ];

  return Menu.buildFromTemplate(template);
}
