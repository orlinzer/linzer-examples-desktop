import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createSeedSnippets } from "../shared/seed";
import { isSnippetLanguage, mergeImportedSnippets, validateSnippetInput } from "../shared/snippets";
import type { CreateSnippetInput, Snippet, UpdateSnippetInput } from "../shared/types";

export interface SnippetRepository {
  list(): Promise<Snippet[]>;
  get(id: string): Promise<Snippet | null>;
  create(
    input: CreateSnippetInput
  ): Promise<{ ok: true; data: Snippet } | { ok: false; error: string }>;
  update(
    id: string,
    input: UpdateSnippetInput
  ): Promise<{ ok: true; data: Snippet } | { ok: false; error: string }>;
  delete(id: string): Promise<boolean>;
  toggleFavorite(id: string): Promise<Snippet | null>;
  recordCopy(id: string): Promise<Snippet | null>;
  importFromJson(
    jsonText: string
  ): Promise<{ ok: true; added: number; skipped: number } | { ok: false; error: string }>;
  resetDemo(): Promise<Snippet[]>;
}

function isValidSnippetRecord(value: unknown): value is Snippet {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.language === "string" &&
    isSnippetLanguage(candidate.language) &&
    typeof candidate.code === "string" &&
    typeof candidate.description === "string" &&
    Array.isArray(candidate.tags) &&
    typeof candidate.favorite === "boolean" &&
    typeof candidate.usageCount === "number" &&
    typeof candidate.createdAt === "string" &&
    typeof candidate.updatedAt === "string"
  );
}

export class JsonFileSnippetRepository implements SnippetRepository {
  private readonly filePath: string;
  private writeQueue: Promise<unknown> = Promise.resolve();

  constructor(filePath: string) {
    this.filePath = resolve(filePath);
  }

  private async readSnippets(): Promise<Snippet[]> {
    try {
      const raw = await readFile(this.filePath, "utf8");
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every(isValidSnippetRecord)) {
        return parsed;
      }
    } catch {
      // Missing or invalid store file: initialize with demo seed snippets.
    }

    const seed = createSeedSnippets();
    await this.persistSnippets(seed);
    return seed;
  }

  private async persistSnippets(snippets: Snippet[]): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.${randomUUID()}.tmp`;
    await writeFile(tempPath, JSON.stringify(snippets, null, 2), "utf8");
    await rename(tempPath, this.filePath);
  }

  private enqueue<T>(
    operation: (snippets: Snippet[]) => { snippets: Snippet[]; result: T }
  ): Promise<T> {
    const task = this.writeQueue.then(async () => {
      const current = await this.readSnippets();
      const { snippets, result } = operation(current);
      await this.persistSnippets(snippets);
      return result;
    });
    this.writeQueue = task.catch(() => undefined);
    return task;
  }

  async list(): Promise<Snippet[]> {
    return this.readSnippets();
  }

  async get(id: string): Promise<Snippet | null> {
    const snippets = await this.readSnippets();
    return snippets.find((item) => item.id === id) ?? null;
  }

  async create(
    input: CreateSnippetInput
  ): Promise<{ ok: true; data: Snippet } | { ok: false; error: string }> {
    const validated = validateSnippetInput(input);
    if (!validated.ok) {
      return validated;
    }

    return this.enqueue((snippets) => {
      const now = new Date().toISOString();
      const created: Snippet = {
        id: `snip-${randomUUID()}`,
        ...validated.data,
        usageCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      return {
        snippets: [created, ...snippets],
        result: { ok: true as const, data: created },
      };
    });
  }

  async update(
    id: string,
    input: UpdateSnippetInput
  ): Promise<{ ok: true; data: Snippet } | { ok: false; error: string }> {
    return this.enqueue<{ ok: true; data: Snippet } | { ok: false; error: string }>((snippets) => {
      const index = snippets.findIndex((item) => item.id === id);
      if (index === -1) {
        return { snippets, result: { ok: false as const, error: "Snippet not found." } };
      }
      const existing = snippets[index];
      if (!existing) {
        return { snippets, result: { ok: false as const, error: "Snippet not found." } };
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
        return { snippets, result: validated };
      }

      const updated: Snippet = {
        ...existing,
        ...validated.data,
        updatedAt: new Date().toISOString(),
      };
      const next = [...snippets];
      next[index] = updated;
      return { snippets: next, result: { ok: true as const, data: updated } };
    });
  }

  async delete(id: string): Promise<boolean> {
    return this.enqueue((snippets) => {
      const next = snippets.filter((item) => item.id !== id);
      return { snippets: next, result: next.length < snippets.length };
    });
  }

  async toggleFavorite(id: string): Promise<Snippet | null> {
    return this.enqueue((snippets) => {
      const index = snippets.findIndex((item) => item.id === id);
      if (index === -1) {
        return { snippets, result: null };
      }
      const existing = snippets[index];
      if (!existing) {
        return { snippets, result: null };
      }
      const updated: Snippet = {
        ...existing,
        favorite: !existing.favorite,
        updatedAt: new Date().toISOString(),
      };
      const next = [...snippets];
      next[index] = updated;
      return { snippets: next, result: updated };
    });
  }

  async recordCopy(id: string): Promise<Snippet | null> {
    return this.enqueue((snippets) => {
      const index = snippets.findIndex((item) => item.id === id);
      if (index === -1) {
        return { snippets, result: null };
      }
      const existing = snippets[index];
      if (!existing) {
        return { snippets, result: null };
      }
      const updated: Snippet = {
        ...existing,
        usageCount: existing.usageCount + 1,
        updatedAt: new Date().toISOString(),
      };
      const next = [...snippets];
      next[index] = updated;
      return { snippets: next, result: updated };
    });
  }

  async importFromJson(
    jsonText: string
  ): Promise<{ ok: true; added: number; skipped: number } | { ok: false; error: string }> {
    return this.enqueue<
      { ok: true; added: number; skipped: number } | { ok: false; error: string }
    >((snippets) => {
      const merged = mergeImportedSnippets(
        jsonText,
        snippets,
        new Date().toISOString(),
        () => `snip-${randomUUID()}`
      );
      if (!merged.ok) {
        return { snippets, result: merged };
      }
      return {
        snippets: merged.snippets,
        result: { ok: true as const, added: merged.added, skipped: merged.skipped },
      };
    });
  }

  async resetDemo(): Promise<Snippet[]> {
    return this.enqueue(() => {
      const seed = createSeedSnippets();
      return { snippets: seed, result: seed };
    });
  }
}
