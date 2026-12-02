import { useState, type FormEvent } from "react";
import { normalizeTags } from "../../shared/snippets";
import {
  LANGUAGE_META,
  SNIPPET_LANGUAGES,
  type CreateSnippetInput,
  type Snippet,
  type SnippetLanguage,
} from "../../shared/types";

interface SnippetEditorFormProps {
  mode: "create" | "edit";
  initial?: Snippet;
  onSave: (input: CreateSnippetInput) => Promise<{ ok: true } | { ok: false; error: string }>;
  onCancel: () => void;
}

export function SnippetEditorForm({ mode, initial, onSave, onCancel }: SnippetEditorFormProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [language, setLanguage] = useState<SnippetLanguage>(initial?.language ?? "bash");
  const [tagsInput, setTagsInput] = useState(initial ? initial.tags.join(", ") : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [code, setCode] = useState(initial?.code ?? "");
  const [favorite, setFavorite] = useState(initial?.favorite ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await onSave({
        title,
        language,
        code,
        description,
        tags: normalizeTags(tagsInput),
        favorite,
      });
      if (!result.ok) {
        setError(result.error);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="editor-form">
      <div className="editor-header">
        <h2>{mode === "create" ? "New Snippet" : "Edit Snippet"}</h2>
        <div className="editor-actions">
          <button type="button" onClick={onCancel} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? "Saving..." : mode === "create" ? "Create Snippet" : "Save Changes"}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="alert-error">
          {error}
        </div>
      )}

      <div className="form-grid">
        <div className="field span-2">
          <label htmlFor="snippet-title">Title</label>
          <input
            id="snippet-title"
            type="text"
            required
            maxLength={100}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Docker Compose Clean Rebuild"
          />
        </div>

        <div className="field">
          <label htmlFor="snippet-language">Language</label>
          <select
            id="snippet-language"
            value={language}
            onChange={(event) => setLanguage(event.target.value as SnippetLanguage)}
          >
            {SNIPPET_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {LANGUAGE_META[lang].label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="snippet-tags">Tags (comma-separated)</label>
          <input
            id="snippet-tags"
            type="text"
            value={tagsInput}
            onChange={(event) => setTagsInput(event.target.value)}
            placeholder="git, workflow, ci"
          />
        </div>

        <div className="field span-2">
          <label htmlFor="snippet-description">Description</label>
          <input
            id="snippet-description"
            type="text"
            maxLength={300}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Short explanation of what this command or snippet does..."
          />
        </div>

        <div className="field span-2">
          <label htmlFor="snippet-code">Code / Command</label>
          <textarea
            id="snippet-code"
            rows={11}
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="Paste command or code snippet here..."
            className="code-textarea"
            spellCheck={false}
          />
        </div>

        <label className="checkbox-row span-2">
          <input
            type="checkbox"
            checked={favorite}
            onChange={(event) => setFavorite(event.target.checked)}
          />
          <span>Pin to Favorites</span>
        </label>
      </div>
    </form>
  );
}
