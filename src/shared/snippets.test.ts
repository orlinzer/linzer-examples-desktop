import { describe, expect, it } from "vitest";
import { createSeedSnippets } from "./seed";
import {
  collectTagCounts,
  filterAndSortSnippets,
  mergeImportedSnippets,
  normalizeTags,
  validateSnippetInput,
} from "./snippets";

describe("snippet domain logic", () => {
  it("normalizes, deduplicates, strips #, and caps tags", () => {
    expect(normalizeTags("#Git, CI , git, , docker, rust")).toEqual([
      "git",
      "ci",
      "docker",
      "rust",
    ]);
    expect(normalizeTags(["a", "b", "c", "d", "e", "f", "g", "h", "i"])).toHaveLength(8);
  });

  it("validates snippet creation inputs and trims trailing whitespace", () => {
    const valid = validateSnippetInput({
      title: "  Health Check Curl  ",
      language: "bash",
      code: "curl -fsS http://localhost:3200/api/health   \n",
      description: "  Check local health endpoint ",
      tags: ["HTTP", "debug"],
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.title).toBe("Health Check Curl");
      expect(valid.data.code).toBe("curl -fsS http://localhost:3200/api/health");
      expect(valid.data.tags).toEqual(["http", "debug"]);
    }

    expect(validateSnippetInput({ title: "", language: "bash", code: "ls" }).ok).toBe(false);
    expect(validateSnippetInput({ title: "Empty", language: "bash", code: "   " }).ok).toBe(false);
  });

  it("filters by language, tag, favorites, and multi-field query with favorites sorted first", () => {
    const seed = createSeedSnippets();

    const filtered = filterAndSortSnippets(seed, {
      query: "clippy",
      language: "rust",
      tag: "ci",
      favoritesOnly: true,
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe("snip-rust-verify");

    const allSorted = filterAndSortSnippets(seed, {
      query: "",
      language: "all",
      tag: null,
      favoritesOnly: false,
    });
    expect(allSorted[0]?.favorite).toBe(true);
    expect(allSorted[allSorted.length - 1]?.favorite).toBe(false);
  });

  it("collects tag counts sorted by frequency", () => {
    const counts = collectTagCounts(createSeedSnippets());
    expect(counts[0]?.count).toBeGreaterThanOrEqual(counts[counts.length - 1]?.count ?? 0);
    expect(counts.some((item) => item.tag === "ci" && item.count === 2)).toBe(true);
  });

  it("merges JSON backups while skipping duplicates and invalid records", () => {
    const existing = createSeedSnippets();
    const json = JSON.stringify({
      version: 1,
      snippets: [
        {
          title: "Prune Merged Local Git Branches",
          language: "git",
          code: "duplicate",
        },
        {
          title: "Tail Nginx Access Log",
          language: "bash",
          code: "tail -f /var/log/nginx/access.log",
          tags: ["ops", "logs"],
        },
        {
          title: "",
          language: "bash",
          code: "invalid empty title",
        },
      ],
    });

    let seq = 1;
    const result = mergeImportedSnippets(
      json,
      existing,
      "2026-12-02T19:00:00.000Z",
      () => `imp-${seq++}`
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.added).toBe(1);
      expect(result.skipped).toBe(2);
      expect(result.snippets.some((item) => item.id === "imp-1")).toBe(true);
    }

    expect(
      mergeImportedSnippets("{bad json", existing, "2026-12-02T19:00:00.000Z", () => "x").ok
    ).toBe(false);
  });
});
