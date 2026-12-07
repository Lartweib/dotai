---
title: Check your setup with dotai doctor
description: Find out what changed outside dotai since it wrote your files, and fix what can be fixed.
sidebar:
  order: 3
---

`dotai doctor` compares what dotai recorded with what is on disk. It writes nothing, and exits with code 3 when it finds a problem.

```sh
dotai doctor
dotai doctor --fix
dotai doctor --json
```

## What it checks

- Each file of the install state and of every project record, by its hash.
- Each key dotai owns in a settings file or in a file merged by key, including Claude Code's MCP servers in its `.claude.json`.
- The marker of each project, and the entries of `~/.dotai/projects.json` and the records whose project is gone.
- The `.git/info/exclude` block of each project, which stays pending until the project is in a git repository.

## What it can fix

`--fix` writes the exclude block of each project whose entries are pending or missing, as its record lists them, after a backup, as the next apply would. It repairs nothing else: for the rest, run `dotai apply` or `dotai install` again, or `dotai restore`.

## Reading a finding

Each finding has a stable `code`. The ones you are most likely to see:

| Code | Meaning |
|---|---|
| `file-changed` | A file dotai owns holds something else now. |
| `file-missing` | A file dotai owns is gone. |
| `key-changed`, `key-missing` | A key dotai owns in a settings file holds another value, or is gone. |
| `marker-mismatch` | The project marker is missing or does not say what the record says. |
| `exclude-missing`, `exclude-pending` | The project's `.git/info/exclude` block is missing or not written yet. Both are fixable with `--fix`. |
| `onboarding-hook-stale` | The session-start hook runs a dotai binary that is gone, as after an upgrade or a move. Run `dotai install` with the dotai you use. |
| `install-interrupted`, `apply-interrupted` | A journal the next install, apply or `restore --project` rolls back. |

With `--json`, every command prints one envelope, and `doctor` lists its findings in `data`.

## When something looks wrong

1. Run `dotai doctor` and read the findings.
2. If you edited a file by hand on purpose, the finding only says it differs from what dotai wrote. `doctor` never changes it.
3. To go back to what dotai wrote, install or apply again, or use [`dotai restore`](/docs/guides/safety/).
