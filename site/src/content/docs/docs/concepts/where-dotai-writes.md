---
title: What dotai writes where
description: "Every place dotai creates or changes a file: its own home, the cache, your agents' directories and your projects."
sidebar:
  order: 5
---

dotai writes in five places. Three belong to dotai alone and two are shared with your agents and your projects. Paths use `~` for your home directory.

| Place | Holds | Written by | Undone by |
|---|---|---|---|
| The `dotai` binary and your `PATH` | The program | The install script | [Uninstall](/docs/guides/uninstall/) |
| `~/.dotai/` | Install state, backups, packs, project records | Every command that writes | `dotai restore`, then deleting the folder |
| The cache | The pinned rulesync binary | The first plan or install | Deleting the folder |
| Your agents' directories | The pack's rules, skills, agents, hooks and settings | `dotai install` | `dotai restore` |
| Your projects | A profile's files and a marker | `dotai apply` | `dotai restore --project` |

## The binary and PATH

The install script puts `dotai` in `~/.local/bin` (`%LOCALAPPDATA%\Programs\dotai` on Windows), or in the directory you chose. When that directory is not on your `PATH`, it adds a line to your shell profile, or the directory to your user `Path` on Windows. [Install dotai](/docs/getting-started/install/#what-it-changes-on-path) lists the files.

## `~/.dotai/`

| Path | What it is |
|---|---|
| `state.json` | The install state: what the last install wrote, the hash of each file and each settings key it owns. `restore` removes it when nothing is left to undo. |
| `backups/<id>/` | One folder per install or restore: a `manifest.json`, and a copy of each file that was replaced or removed. An install that only creates files has a manifest and no copies. |
| `isolated/` | The isolated install: one directory per agent, such as `claude/`, `gemini/` and `opencode/`. `dotai run` points the agent here. |
| `tools/` | The scripts and files a pack's `dotai/tools/` installs. |
| `packs.json` | The registry of packs you added. |
| `packs/` | The clone of each pack added from GitHub, at `packs/github.com/<owner>/<repo>`. A pack added with `--dir` stays where it is. |
| `projects.json` | The keys dotai owns in your agents' home files on behalf of projects, such as Claude Code's MCP servers in `~/.claude.json`. |
| `projects/<id>/` | The record of one project, `record.json`, and the backups of its applies and restores. It lives here, not in the project, so cleaning the worktree loses nothing. |
| `lock` | Exists only while a command writes. A copy left behind by a crash is safe to delete; see [Troubleshooting](/docs/guides/troubleshooting/#another-dotai-is-running). |

## The cache

dotai downloads the rulesync version a pack pins once and keeps it at `<cache>/rulesync/<version>/`. `<cache>` is `DOTAI_CACHE_DIR` when that variable is set. Otherwise it is a `dotai` folder in your user cache directory, as the operating system defines it: `%LocalAppData%` on Windows, `$XDG_CACHE_HOME` or `~/.cache` on Linux, `~/Library/Caches` on macOS.

A dry run writes this cache and nothing else.

## Your agents' directories

Where the files go depends on the install mode.

| Mode | Where |
|---|---|
| `isolated` (the default for a first install) | `~/.dotai/isolated/<agent>/`. Your own configuration is not touched. |
| `replace` | The agent's own directory: `~/.claude/` and keys of `~/.claude.json` for Claude Code, `~/.gemini/` for agy, `~/.config/opencode/` for OpenCode. |

In a settings file, dotai owns only the keys the pack puts there, and records them. The keys the agent writes stay. Credentials are never backed up or removed. In replace mode, what dotai wipes is moved into a backup first, and `dotai restore` moves it back.

## Your projects

`dotai apply --profile <name>` writes in the top of the project's git worktree:

| Path | What it is |
|---|---|
| `.claude/`, `.agents/`, `.opencode/` | The profile's files for each agent, in local targets such as `.claude/rules/<name>.md` or `.claude/settings.local.json`. A target that git tracks is skipped. |
| `.dotai/state.json` | The marker: the pack, variant and profiles applied. dotai never trusts it for ownership. |
| `.dotai/onboarding.json` | The fingerprint the session-start hook compares, written by `apply` and by `dotai onboarding dismiss`. |
| `.dotai/config.yaml` | Yours and the pack's. dotai never writes it. |
| `.git/info/exclude` | A block between `# >>> dotai` and `# <<< dotai` listing every file above, so `git status` stays clean. Outside a git repository the entries wait, and `dotai doctor --fix` writes them later. |

dotai refuses to apply in your home directory or a drive root, so a project's `.claude` is never your own.

`dotai restore --project` deletes what the apply created, puts back what it overwrote, removes the block from `.git/info/exclude`, and removes `.dotai/` after copying it into a backup.

## What dotai does not touch

- A file git tracks in a project.
- Credentials: they are never backed up, changed or removed.
- Any key in a settings file that the pack did not put there.
- Anything outside the places above.
