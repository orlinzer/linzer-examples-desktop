import type { Snippet } from "./types";

export function createSeedSnippets(): Snippet[] {
  return [
    {
      id: "snip-git-cleanup",
      title: "Prune Merged Local Git Branches",
      language: "git",
      code: `git fetch --prune
git branch --merged main | grep -Ev '(^\\*|main|dev)' | xargs -r git branch -d`,
      description:
        "Safely deletes local branches already merged into main while keeping main and dev.",
      tags: ["git", "cleanup", "workflow"],
      favorite: true,
      usageCount: 14,
      createdAt: "2026-12-01T09:00:00.000Z",
      updatedAt: "2026-12-02T14:20:00.000Z",
    },
    {
      id: "snip-docker-reset",
      title: "Docker Compose Clean Rebuild",
      language: "docker",
      code: `docker compose down -v --remove-orphans
docker compose up --build --force-recreate`,
      description: "Tears down containers and volumes, then rebuilds images from scratch.",
      tags: ["docker", "compose", "local-dev"],
      favorite: true,
      usageCount: 9,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-02T13:10:00.000Z",
    },
    {
      id: "snip-rust-verify",
      title: "Rust Strict CI Verification",
      language: "rust",
      code: `cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace`,
      description: "Runs rustfmt, zero-warning clippy checks, and the full workspace test suite.",
      tags: ["rust", "ci", "quality"],
      favorite: true,
      usageCount: 11,
      createdAt: "2026-12-01T11:30:00.000Z",
      updatedAt: "2026-12-02T12:00:00.000Z",
    },
    {
      id: "snip-ts-exhaustive",
      title: "TypeScript Exhaustive Switch Guard",
      language: "typescript",
      code: `export function assertNever(value: never): never {
  throw new Error(\`Unhandled discriminated union case: \${String(value)}\`);
}`,
      description: "Compile-time exhaustiveness check helper for discriminated unions.",
      tags: ["typescript", "patterns", "type-safety"],
      favorite: false,
      usageCount: 6,
      createdAt: "2026-12-01T12:00:00.000Z",
      updatedAt: "2026-12-02T10:45:00.000Z",
    },
    {
      id: "snip-sql-active-queries",
      title: "PostgreSQL Active Long-Running Queries",
      language: "sql",
      code: `SELECT pid, now() - query_start AS duration, state, left(query, 120) AS sql
FROM pg_stat_activity
WHERE state <> 'idle'
ORDER BY duration DESC
LIMIT 15;`,
      description: "Inspects currently running PostgreSQL queries sorted by elapsed duration.",
      tags: ["postgres", "sql", "debugging"],
      favorite: false,
      usageCount: 5,
      createdAt: "2026-12-01T14:00:00.000Z",
      updatedAt: "2026-12-02T09:30:00.000Z",
    },
    {
      id: "snip-bash-port-check",
      title: "Find Process Listening on Local Port",
      language: "bash",
      code: `ss -tulpn | grep :3200`,
      description: "Checks which local Linux process is bound to a specific TCP/UDP port.",
      tags: ["linux", "networking", "debugging"],
      favorite: false,
      usageCount: 8,
      createdAt: "2026-12-01T15:00:00.000Z",
      updatedAt: "2026-12-01T18:00:00.000Z",
    },
    {
      id: "snip-gh-ci-concurrency",
      title: "GitHub Actions Cancel Superseded Runs",
      language: "yaml",
      code: `concurrency:
  group: \${{ github.workflow }}-\${{ github.ref }}
  cancel-in-progress: true`,
      description: "Cancels outdated workflow runs automatically when new commits are pushed.",
      tags: ["github-actions", "ci", "yaml"],
      favorite: false,
      usageCount: 4,
      createdAt: "2026-12-01T16:00:00.000Z",
      updatedAt: "2026-12-01T17:15:00.000Z",
    },
  ];
}
