export const SNIPPET_LANGUAGES = [
  "bash",
  "typescript",
  "rust",
  "sql",
  "docker",
  "git",
  "yaml",
  "json",
  "other",
] as const;

export type SnippetLanguage = (typeof SNIPPET_LANGUAGES)[number];

export interface LanguageMeta {
  id: SnippetLanguage;
  label: string;
  color: string;
}

export const LANGUAGE_META: Record<SnippetLanguage, LanguageMeta> = {
  bash: { id: "bash", label: "Bash / Shell", color: "#22c55e" },
  typescript: { id: "typescript", label: "TypeScript", color: "#38bdf8" },
  rust: { id: "rust", label: "Rust", color: "#f97316" },
  sql: { id: "sql", label: "SQL", color: "#a855f7" },
  docker: { id: "docker", label: "Docker", color: "#0ea5e9" },
  git: { id: "git", label: "Git", color: "#f43f5e" },
  yaml: { id: "yaml", label: "YAML", color: "#eab308" },
  json: { id: "json", label: "JSON", color: "#14b8a6" },
  other: { id: "other", label: "Other", color: "#94a3b8" },
};

export interface Snippet {
  id: string;
  title: string;
  language: SnippetLanguage;
  code: string;
  description: string;
  tags: string[];
  favorite: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSnippetInput {
  title: string;
  language: SnippetLanguage;
  code: string;
  description?: string;
  tags?: string[];
  favorite?: boolean;
}

export interface UpdateSnippetInput {
  title?: string;
  language?: SnippetLanguage;
  code?: string;
  description?: string;
  tags?: string[];
  favorite?: boolean;
}

export interface SnippetFilter {
  query: string;
  language: "all" | SnippetLanguage;
  tag: string | null;
  favoritesOnly: boolean;
}

export interface TagCount {
  tag: string;
  count: number;
}

export interface ImportSnippetsResult {
  canceled: boolean;
  added: number;
  skipped: number;
  filePath?: string;
  error?: string;
}

export interface ExportSnippetsResult {
  canceled: boolean;
  count: number;
  filePath?: string;
}
