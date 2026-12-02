import {
  LANGUAGE_META,
  SNIPPET_LANGUAGES,
  type CreateSnippetInput,
  type Snippet,
  type SnippetFilter,
  type SnippetLanguage,
  type TagCount,
} from "./types";

const VALID_LANGUAGES = new Set<string>(SNIPPET_LANGUAGES);

export function isSnippetLanguage(value: string): value is SnippetLanguage {
  return VALID_LANGUAGES.has(value);
}

export function normalizeTags(raw: string | string[] | undefined): string[] {
  if (!raw) {
    return [];
  }
  const parts = Array.isArray(raw) ? raw : raw.split(",");
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of parts) {
    const cleaned = part.trim().toLowerCase().replace(/^#/, "");
    if (cleaned.length === 0 || cleaned.length > 24 || seen.has(cleaned)) {
      continue;
    }
    seen.add(cleaned);
    result.push(cleaned);
    if (result.length >= 8) {
      break;
    }
  }

  return result;
}

export interface ValidatedSnippetData {
  title: string;
  language: SnippetLanguage;
  code: string;
  description: string;
  tags: string[];
  favorite: boolean;
}

export type ValidationOutcome<T> = { ok: true; data: T } | { ok: false; error: string };

export function validateSnippetInput(
  input: CreateSnippetInput
): ValidationOutcome<ValidatedSnippetData> {
  const title = input.title.trim();
  if (title.length === 0) {
    return { ok: false, error: "Title is required." };
  }
  if (title.length > 100) {
    return { ok: false, error: "Title must be 100 characters or fewer." };
  }

  if (!isSnippetLanguage(input.language)) {
    return { ok: false, error: "Select a valid language." };
  }

  const code = input.code.replace(/\r\n/g, "\n").trimEnd();
  if (code.trim().length === 0) {
    return { ok: false, error: "Snippet code or command is required." };
  }
  if (code.length > 20_000) {
    return { ok: false, error: "Snippet code exceeds the 20,000 character limit." };
  }

  const description = (input.description ?? "").trim();
  if (description.length > 300) {
    return { ok: false, error: "Description must be 300 characters or fewer." };
  }

  return {
    ok: true,
    data: {
      title,
      language: input.language,
      code,
      description,
      tags: normalizeTags(input.tags),
      favorite: Boolean(input.favorite),
    },
  };
}

export function filterAndSortSnippets(snippets: Snippet[], filter: SnippetFilter): Snippet[] {
  const query = filter.query.trim().toLowerCase();

  return snippets
    .filter((snippet) => {
      if (filter.favoritesOnly && !snippet.favorite) {
        return false;
      }
      if (filter.language !== "all" && snippet.language !== filter.language) {
        return false;
      }
      if (filter.tag && !snippet.tags.includes(filter.tag)) {
        return false;
      }
      if (query.length > 0) {
        const langLabel = LANGUAGE_META[snippet.language].label.toLowerCase();
        const matches =
          snippet.title.toLowerCase().includes(query) ||
          snippet.description.toLowerCase().includes(query) ||
          snippet.code.toLowerCase().includes(query) ||
          langLabel.includes(query) ||
          snippet.tags.some((tag) => tag.includes(query));
        if (!matches) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      if (a.favorite !== b.favorite) {
        return a.favorite ? -1 : 1;
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

export function collectTagCounts(snippets: Snippet[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const snippet of snippets) {
    for (const tag of snippet.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export interface MergeImportOutput {
  ok: true;
  snippets: Snippet[];
  added: number;
  skipped: number;
}

export interface MergeImportFailure {
  ok: false;
  error: string;
}

export function mergeImportedSnippets(
  jsonText: string,
  existing: Snippet[],
  nowIso: string,
  createId: () => string
): MergeImportOutput | MergeImportFailure {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: "Selected file does not contain valid JSON." };
  }

  const rawList = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as Record<string, unknown>).snippets)
      ? ((parsed as Record<string, unknown>).snippets as unknown[])
      : null;

  if (!rawList) {
    return {
      ok: false,
      error: 'Expected a JSON array of snippets or an object with a "snippets" array.',
    };
  }

  const existingKeys = new Set(
    existing.map((item) => `${item.language}:${item.title.trim().toLowerCase()}`)
  );
  const merged = existing.map((item) => ({ ...item, tags: [...item.tags] }));

  let added = 0;
  let skipped = 0;

  for (const entry of rawList) {
    if (!entry || typeof entry !== "object") {
      skipped += 1;
      continue;
    }
    const candidate = entry as Record<string, unknown>;
    const validated = validateSnippetInput({
      title: typeof candidate.title === "string" ? candidate.title : "",
      language:
        typeof candidate.language === "string" && isSnippetLanguage(candidate.language)
          ? candidate.language
          : "other",
      code: typeof candidate.code === "string" ? candidate.code : "",
      description: typeof candidate.description === "string" ? candidate.description : "",
      tags: Array.isArray(candidate.tags)
        ? candidate.tags.filter((tag): tag is string => typeof tag === "string")
        : [],
      favorite: Boolean(candidate.favorite),
    });

    if (!validated.ok) {
      skipped += 1;
      continue;
    }

    const dedupeKey = `${validated.data.language}:${validated.data.title.toLowerCase()}`;
    if (existingKeys.has(dedupeKey)) {
      skipped += 1;
      continue;
    }

    existingKeys.add(dedupeKey);
    merged.push({
      id: createId(),
      ...validated.data,
      usageCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    added += 1;
  }

  return { ok: true, snippets: merged, added, skipped };
}
