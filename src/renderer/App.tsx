import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatRuntimeSummary, type RuntimeInfo } from "../shared/ipc";
import { collectTagCounts, filterAndSortSnippets } from "../shared/snippets";
import {
  LANGUAGE_META,
  SNIPPET_LANGUAGES,
  type CreateSnippetInput,
  type Snippet,
  type SnippetLanguage,
} from "../shared/types";
import { getDesktopApi } from "./api-client";
import { SnippetEditorForm } from "./components/SnippetEditorForm";

type EditorMode = "view" | "create" | "edit";

export function App() {
  const api = useMemo(() => getDesktopApi(), []);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState<EditorMode>("view");
  const [runtimeInfo, setRuntimeInfo] = useState<RuntimeInfo | null>(null);

  const [query, setQuery] = useState("");
  const [languageFilter, setLanguageFilter] = useState<"all" | SnippetLanguage>("all");
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const reloadSnippets = useCallback(
    async (preferredId?: string | null) => {
      const loaded = await api.listSnippets();
      setSnippets(loaded);
      setSelectedId((prev) => {
        const candidate = preferredId !== undefined ? preferredId : prev;
        if (candidate && loaded.some((item) => item.id === candidate)) {
          return candidate;
        }
        return loaded[0]?.id ?? null;
      });
    },
    [api]
  );

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const [info, loaded] = await Promise.all([api.getRuntimeInfo(), api.listSnippets()]);
      if (!active) {
        return;
      }
      setRuntimeInfo(info);
      setSnippets(loaded);
      setSelectedId(loaded[0]?.id ?? null);
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, [api]);

  const visibleSnippets = useMemo(
    () =>
      filterAndSortSnippets(snippets, {
        query,
        language: languageFilter,
        tag: tagFilter,
        favoritesOnly,
      }),
    [snippets, query, languageFilter, tagFilter, favoritesOnly]
  );

  const selectedSnippet = useMemo(
    () => snippets.find((item) => item.id === selectedId) ?? visibleSnippets[0] ?? null,
    [snippets, selectedId, visibleSnippets]
  );

  const tagCounts = useMemo(() => collectTagCounts(snippets), [snippets]);

  const languageCounts = useMemo(() => {
    const map = new Map<SnippetLanguage, number>();
    for (const item of snippets) {
      map.set(item.language, (map.get(item.language) ?? 0) + 1);
    }
    return map;
  }, [snippets]);

  const handleCopy = useCallback(
    async (id: string) => {
      const result = await api.copySnippet(id);
      if (result.ok) {
        setSnippets((prev) => prev.map((item) => (item.id === id ? result.data : item)));
        showToast(`Copied "${result.data.title}" to clipboard`);
      }
    },
    [api, showToast]
  );

  const handleExport = useCallback(async () => {
    const result = await api.exportJson();
    if (!result.canceled) {
      showToast(`Exported ${result.count} snippets to JSON`);
    }
  }, [api, showToast]);

  const handleImport = useCallback(async () => {
    const result = await api.importJson();
    if (result.canceled) {
      return;
    }
    if (result.error) {
      showToast(`Import failed: ${result.error}`);
      return;
    }
    await reloadSnippets();
    showToast(`Imported ${result.added} snippets (${result.skipped} skipped)`);
  }, [api, reloadSnippets, showToast]);

  useEffect(() => {
    const unsubscribe = api.onMenuAction((action) => {
      if (action === "new-snippet") {
        setEditorMode("create");
        setConfirmDelete(false);
      } else if (action === "focus-search") {
        searchInputRef.current?.focus();
      } else if (action === "export-json") {
        void handleExport();
      } else if (action === "import-json") {
        void handleImport();
      }
    });
    return unsubscribe;
  }, [api, handleExport, handleImport]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (key === "n") {
        event.preventDefault();
        setEditorMode("create");
        setConfirmDelete(false);
      } else if (key === "c" && event.shiftKey && selectedSnippet && editorMode === "view") {
        event.preventDefault();
        void handleCopy(selectedSnippet.id);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editorMode, handleCopy, selectedSnippet]);

  async function handleCreate(input: CreateSnippetInput) {
    const result = await api.createSnippet(input);
    if (!result.ok) {
      return result;
    }
    await reloadSnippets(result.data.id);
    setEditorMode("view");
    showToast(`Created "${result.data.title}"`);
    return { ok: true as const };
  }

  async function handleUpdate(input: CreateSnippetInput) {
    if (!selectedSnippet) {
      return { ok: false as const, error: "No snippet selected." };
    }
    const result = await api.updateSnippet(selectedSnippet.id, input);
    if (!result.ok) {
      return result;
    }
    await reloadSnippets(result.data.id);
    setEditorMode("view");
    showToast(`Saved "${result.data.title}"`);
    return { ok: true as const };
  }

  async function handleToggleFavorite(id: string) {
    const result = await api.toggleFavorite(id);
    if (result.ok) {
      setSnippets((prev) => prev.map((item) => (item.id === id ? result.data : item)));
    }
  }

  async function handleDelete(id: string) {
    const result = await api.deleteSnippet(id);
    if (result.ok) {
      setConfirmDelete(false);
      await reloadSnippets(null);
      showToast("Snippet deleted");
    }
  }

  async function handleResetDemo() {
    const restored = await api.resetDemo();
    setSnippets(restored);
    setSelectedId(restored[0]?.id ?? null);
    setLanguageFilter("all");
    setTagFilter(null);
    setFavoritesOnly(false);
    setQuery("");
    setEditorMode("view");
    showToast("Demo snippets restored");
  }

  const favoriteCount = snippets.filter((item) => item.favorite).length;

  return (
    <div className="shell">
      <div className="workspace">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-icon">&gt;_</span>
            <div>
              <h1>Snippet Vault</h1>
              <p>Electron Desktop</p>
            </div>
          </div>

          <div className="nav-group">
            <p className="nav-heading">Views</p>
            <button
              type="button"
              onClick={() => {
                setFavoritesOnly(false);
                setLanguageFilter("all");
                setTagFilter(null);
              }}
              className={`nav-item ${!favoritesOnly && languageFilter === "all" && !tagFilter ? "active" : ""}`}
            >
              <span>All Snippets</span>
              <span className="count-pill">{snippets.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setFavoritesOnly((value) => !value)}
              className={`nav-item ${favoritesOnly ? "active" : ""}`}
            >
              <span>★ Favorites</span>
              <span className="count-pill">{favoriteCount}</span>
            </button>
          </div>

          <div className="nav-group">
            <p className="nav-heading">Languages</p>
            {SNIPPET_LANGUAGES.filter((lang) => (languageCounts.get(lang) ?? 0) > 0).map((lang) => {
              const meta = LANGUAGE_META[lang];
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguageFilter((prev) => (prev === lang ? "all" : lang))}
                  className={`nav-item ${languageFilter === lang ? "active" : ""}`}
                >
                  <span className="lang-label">
                    <span className="lang-dot" style={{ backgroundColor: meta.color }} />
                    {meta.label}
                  </span>
                  <span className="count-pill">{languageCounts.get(lang) ?? 0}</span>
                </button>
              );
            })}
          </div>

          {tagCounts.length > 0 && (
            <div className="nav-group">
              <p className="nav-heading">Tags</p>
              <div className="tag-cloud">
                {tagCounts.slice(0, 12).map(({ tag, count }) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTagFilter((prev) => (prev === tag ? null : tag))}
                    className={`tag-chip ${tagFilter === tag ? "active" : ""}`}
                  >
                    #{tag} ({count})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="sidebar-footer">
            <button type="button" onClick={() => void handleImport()} className="btn btn-secondary">
              Import JSON
            </button>
            <button type="button" onClick={() => void handleExport()} className="btn btn-secondary">
              Export JSON
            </button>
            <button type="button" onClick={() => void handleResetDemo()} className="btn-link">
              Reset Demo Data
            </button>
          </div>
        </aside>

        <section className="list-pane">
          <div className="list-toolbar">
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search snippets (Ctrl+K)..."
              className="search-input"
            />
            <button
              type="button"
              onClick={() => {
                setEditorMode("create");
                setConfirmDelete(false);
              }}
              className="btn btn-primary"
            >
              + New
            </button>
          </div>

          <div className="snippet-list">
            {visibleSnippets.length === 0 ? (
              <div className="empty-state">
                <p>No matching snippets</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setLanguageFilter("all");
                    setTagFilter(null);
                    setFavoritesOnly(false);
                  }}
                  className="btn-link"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              visibleSnippets.map((snippet) => {
                const langMeta = LANGUAGE_META[snippet.language];
                const isSelected = selectedSnippet?.id === snippet.id && editorMode !== "create";
                return (
                  <button
                    key={snippet.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(snippet.id);
                      setEditorMode("view");
                      setConfirmDelete(false);
                    }}
                    className={`snippet-card ${isSelected ? "selected" : ""}`}
                  >
                    <div className="snippet-card-top">
                      <span className="lang-pill" style={{ borderColor: langMeta.color }}>
                        {langMeta.label}
                      </span>
                      <span className="card-meta">
                        {snippet.favorite ? "★ " : ""}
                        {snippet.usageCount} copies
                      </span>
                    </div>
                    <p className="snippet-card-title">{snippet.title}</p>
                    {snippet.description && (
                      <p className="snippet-card-desc">{snippet.description}</p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </section>

        <main className="detail-pane">
          {editorMode === "create" ? (
            <SnippetEditorForm
              mode="create"
              onSave={handleCreate}
              onCancel={() => setEditorMode("view")}
            />
          ) : editorMode === "edit" && selectedSnippet ? (
            <SnippetEditorForm
              mode="edit"
              initial={selectedSnippet}
              onSave={handleUpdate}
              onCancel={() => setEditorMode("view")}
            />
          ) : selectedSnippet ? (
            <div className="detail-view">
              <div className="detail-header">
                <div>
                  <div className="detail-badges">
                    <span
                      className="lang-pill"
                      style={{ borderColor: LANGUAGE_META[selectedSnippet.language].color }}
                    >
                      {LANGUAGE_META[selectedSnippet.language].label}
                    </span>
                    <span className="usage-label">Copied {selectedSnippet.usageCount} times</span>
                  </div>
                  <h2>{selectedSnippet.title}</h2>
                  {selectedSnippet.description && (
                    <p className="detail-desc">{selectedSnippet.description}</p>
                  )}
                </div>

                <div className="detail-actions">
                  <button
                    type="button"
                    onClick={() => void handleCopy(selectedSnippet.id)}
                    className="btn btn-primary"
                  >
                    Copy Code
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleFavorite(selectedSnippet.id)}
                    className="btn btn-secondary"
                  >
                    {selectedSnippet.favorite ? "★ Favorited" : "☆ Favorite"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditorMode("edit");
                      setConfirmDelete(false);
                    }}
                    className="btn btn-secondary"
                  >
                    Edit
                  </button>
                </div>
              </div>

              {selectedSnippet.tags.length > 0 && (
                <div className="detail-tags">
                  {selectedSnippet.tags.map((tag) => (
                    <span key={tag} className="tag-static">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="code-frame">
                <div className="code-frame-bar">
                  <span>{LANGUAGE_META[selectedSnippet.language].label}</span>
                  <span>Ctrl+Shift+C to copy</span>
                </div>
                <pre className="code-block">
                  <code>
                    {selectedSnippet.code.split("\n").map((line, index) => (
                      <div key={index} className="code-line">
                        <span className="line-number">{index + 1}</span>
                        <span className="line-content">{line || " "}</span>
                      </div>
                    ))}
                  </code>
                </pre>
              </div>

              <div className="danger-row">
                {confirmDelete ? (
                  <>
                    <span className="danger-text">Delete this snippet permanently?</span>
                    <div className="detail-actions">
                      <button
                        type="button"
                        onClick={() => void handleDelete(selectedSnippet.id)}
                        className="btn btn-danger"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="btn btn-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="btn-link danger-link"
                  >
                    Delete Snippet
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <p>Select a snippet or create a new one.</p>
            </div>
          )}
        </main>
      </div>

      <footer className="statusbar">
        <span>
          {runtimeInfo ? formatRuntimeSummary(runtimeInfo) : "Loading Electron runtime..."}
        </span>
        <span className="statusbar-right">
          {toast ? (
            <strong className="toast">{toast}</strong>
          ) : (
            "Ctrl+K Search · Ctrl+N New · Ctrl+Shift+C Copy"
          )}
        </span>
      </footer>
    </div>
  );
}
