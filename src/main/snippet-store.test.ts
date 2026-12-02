import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { JsonFileSnippetRepository } from "./snippet-store";

describe("JsonFileSnippetRepository", () => {
  let tempDir = "";
  let storePath = "";

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "linzer-snippets-test-"));
    storePath = join(tempDir, "snippets.json");
  });

  afterEach(async () => {
    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it("seeds demo snippets on first run and supports CRUD + favorite + copy count", async () => {
    const repo = new JsonFileSnippetRepository(storePath);
    const initial = await repo.list();
    expect(initial.length).toBeGreaterThan(0);

    const created = await repo.create({
      title: "List Listening Ports",
      language: "bash",
      code: "ss -tulpn",
      tags: ["linux"],
    });
    expect(created.ok).toBe(true);
    if (!created.ok) {
      return;
    }

    const updated = await repo.update(created.data.id, { description: "Shows TCP/UDP sockets" });
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.data.description).toBe("Shows TCP/UDP sockets");
    }

    const toggled = await repo.toggleFavorite(created.data.id);
    expect(toggled?.favorite).toBe(true);

    const copied = await repo.recordCopy(created.data.id);
    expect(copied?.usageCount).toBe(1);

    const deleted = await repo.delete(created.data.id);
    expect(deleted).toBe(true);
    expect(await repo.get(created.data.id)).toBeNull();
  });

  it("recovers gracefully if the local JSON file is corrupt", async () => {
    await writeFile(storePath, "{corrupt json", "utf8");
    const repo = new JsonFileSnippetRepository(storePath);
    const recovered = await repo.list();
    expect(recovered.length).toBeGreaterThan(0);
  });
});
