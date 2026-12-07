---
title: Safety and hooks
description: Dry runs, backups, restore, install modes, and the session-start hook dotai adds.
sidebar:
  order: 4
---

You can try dotai without breaking what already works. The commands below are the day-to-day ones; [The safety model](/docs/concepts/safety-model/) explains how they are built.

## See the plan first

`install`, `apply` and `pack new` take `--dry-run`. It lists each file that would be created, replaced or removed, and for settings files each key. It writes nothing, apart from the rulesync cache.

```sh
dotai install my-pack --dry-run
dotai apply --profile web --dry-run
```

Add `--json` and a script gets the same plan as data.

## Every write has a backup

Before the first write, each file that is replaced or removed is copied into a backup under `~/.dotai/backups`. If something fails, dotai rolls back from it. The install state is written last, to `~/.dotai/state.json`.

Credentials are never backed up or removed. Login stays where the agent keeps it.

## Restore

```sh
dotai restore                 # undo the last install that wrote files
dotai restore <backup-id>     # undo every install back to that one
dotai restore --project       # undo the profiles applied to this project
```

Restore deletes each file the install created and puts back each file it replaced or removed, with its exec bit. In a settings file, only the keys the install wrote are put back; the keys the agent wrote stay.

Before anything is written, every backup and file is checked. A file, or a key of dotai's, that changed after the install is a conflict: on a terminal you are asked once whether to overwrite it; otherwise, and with `--json`, the restore is refused unless you pass `--yes`. What a restore overwrites or deletes is copied into a new backup first.

## Install modes

| Mode | What it does |
|---|---|
| `isolated` (default for a first install) | Installs under `~/.dotai/isolated/`. Your own configuration is not touched. Run it with `dotai run`. |
| `replace` | Resets each selected agent to a fresh install, then installs the pack in its own configuration directory. |

```sh
dotai install my-pack --mode isolated
dotai install my-pack --mode replace --dry-run
```

Without `--mode`, install uses the mode the install state records, or isolated. It never switches a replace install to isolated: run `dotai restore` first.

### Replace mode

- Each entry it wipes is moved into the backup first, with the keys of `~/.claude.json` it wipes, and `dotai restore` moves them back.
- It wipes what dotai does not own only with your consent. On a terminal you are asked once, after the plan. Otherwise, and with `--json`, it is refused unless you pass `--yes`.
- It is refused while an agent it resets is running. An agent it only updates blocks it only when the install would write a file that agent rewrites while it runs: `~/.claude/settings.json` and `~/.claude.json` for Claude Code, `~/.gemini/antigravity-cli/settings.json` and `~/.gemini/config/hooks.json` for agy, `~/.config/opencode/opencode.jsonc` for OpenCode. Close the agent, or pass `--ignore-running` if you are sure.
- `--dry-run` lists what would be wiped, kept and written per agent, and why it would refuse.
- A later replace install of an agent already installed that way only updates the pack: it writes dotai's own files and keys, wipes nothing, and keeps what you added since. On a terminal you are asked which one you want; `--reset` resets again.

## The session-start hook

`dotai install` adds two things to your user scope, unless the pack replaces them:

- A profiling skill, `dotai-profiles`, with a fixed procedure: use only the pack's profiles, detect the stack by content, ask only what is left open, show the dry run, and run `dotai apply` only after you approve. It never commits.
- A `SessionStart` hook in each agent the install renders, which runs `dotai onboarding hook --harness <id>`.

The hook prints one short line, only while the repository is neither set up nor dismissed, or when its profiles may no longer fit. Otherwise it adds nothing to the context. It never blocks a session: on any error, or after one second without an answer, it stays silent. Outside a git worktree it is silent too.

To stop the prompt in a repository:

```sh
dotai onboarding dismiss
```

Sessions stop asking until the repository's fingerprint changes: the pack's identity or revision, its profiles, or the profiles whose hints match a tracked file. In a repository where you applied nothing, the dismissal ends only when a different pack is installed or the set of profiles whose hints match changes.

A pack can replace this onboarding with its own (`onboarding.custom` in the manifest). The plan then warns `onboarding-replaced`, naming the pack and the item.

If you move or upgrade dotai so that the hook points at a binary that is gone, `dotai doctor` reports `onboarding-hook-stale`. Run `dotai install` with the dotai you use to write the hook again.

## Hooks in a pack

A pack's own hooks are a union across layers: `.rulesync/hooks.jsonc` merges in layer order, entries are appended, and an identical entry is kept once. A later layer cannot remove or change an entry. A hook can run a script from the pack's `dotai/tools/` with `${DOTAI_TOOL:<name>}`, which dotai turns into the right command for each OS.

A tool-scoped block such as `claudecode.hooks.sessionStart` replaces the shared hooks of that event for that agent. `dotai validate` warns about it with `hooks-shadowed`; repeat the shared entries in the block to keep both.
