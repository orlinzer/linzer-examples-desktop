import type { DesktopApi } from "../shared/ipc";
import { createSeedSnippets } from "../shared/seed";
import { validateSnippetInput } from "../shared/snippets";
import type { Snippet } from "../shared/types";

function createBrowserFallbackApi(): DesktopApi {
  let snippets: Snippet[] = createSeedSnippets();

  return {
    getRuntimeInfo: async () => ({
      appName: "linzer-examples-desktop",
      platform: "browser-preview",
      electron: "n/a",
      chrome: "browser",
      node: "n/a",
    }),
    listSnippets: async () => snippets.map((item) => ({ ...item, tags: [...item.tags] })),
    createSnippet: async (input) => {
      const validated = validateSnippetInput(input);
      if (!validated.ok) {
        return validated;
      }
      const now = new Date().toISOString();
      const created: Snippet = {
        id: `snip-${Date.now().toString(36)}`,
        ...validated.data,
        usageCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      snippets = [created, ...snippets];
      return { ok: true, data: created };
    },
    updateSnippet: async (id, input) => {
      const existing = snippets.find((item) => item.id === id);
      if (!existing) {
        return { ok: false, error: "Snippet not found." };
      }
      const validated = validateSnippetInput({
        title: input.title ?? existing.title,
        language: input.language ?? existing.language,
        code: input.code ?? existing.code,
        description: input.description ?? existing.description,
        tags: input.tags ?? existing.tags,
        favorite: input.favorite ?? existing.favorite,
      });
      if (!validated.ok) {
        return validated;
      }
      const updated: Snippet = {
        ...existing,
        ...validated.data,
        updatedAt: new Date().toISOString(),
      };
      snippets = snippets.map((item) => (item.id === id ? updated : item));
      return { ok: true, data: updated };
    },
    deleteSnippet: async (id) => {
      snippets = snippets.filter((item) => item.id !== id);
      return { ok: true, data: { id } };
    },
    toggleFavorite: async (id) => {
      const existing = snippets.find((item) => item.id === id);
      if (!existing) {
        return { ok: false, error: "Snippet not found." };
      }
      const updated: Snippet = {
        ...existing,
        favorite: !existing.favorite,
        updatedAt: new Date().toISOString(),
      };
      snippets = snippets.map((item) => (item.id === id ? updated : item));
      return { ok: true, data: updated };
    },
    copySnippet: async (id) => {
      const existing = snippets.find((item) => item.id === id);
      if (!existing) {
        return { ok: false, error: "Snippet not found." };
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(existing.code);
      }
      const updated: Snippet = {
        ...existing,
        usageCount: existing.usageCount + 1,
        updatedAt: new Date().toISOString(),
      };
      snippets = snippets.map((item) => (item.id === id ? updated : item));
      return { ok: true, data: updated };
    },
    exportJson: async () => ({ canceled: true, count: 0 }),
    importJson: async () => ({
      canceled: true,
      added: 0,
      skipped: 0,
      error: "Native file dialogs require running inside Electron.",
    }),
    resetDemo: async () => {
      snippets = createSeedSnippets();
      return snippets;
    },
    onMenuAction: () => () => undefined,
  };
}

let cachedApi: DesktopApi | null = null;

export function getDesktopApi(): DesktopApi {
  if (window.desktopApi) {
    return window.desktopApi;
  }
  if (!cachedApi) {
    cachedApi = createBrowserFallbackApi();
  }
  return cachedApi;
}
