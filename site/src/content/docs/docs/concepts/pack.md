---
title: The pack
description: What a pack holds, how its manifest reads, and where rulesync fits in.
sidebar:
  order: 2
---

A pack is the content dotai installs. Everything opinionated lives in the pack; the engine contains nothing personal. A pack is a `dotai.yaml` manifest plus [layers](/docs/concepts/layers/) in the rulesync layout.

## Layout

```text
my-pack/
  dotai.yaml               # manifest
  base/                    # always applied
    .rulesync/             # rendered by rulesync
    dotai/                 # handled by dotai
  profiles/
    web/                   # same shape as base/
  variants/
    standalone/            # same shape as base/
  mods/
    panel/                 # a Claude Code plugin with a hooks module, named by profiles
```

A pack contains no symbolic links, only regular files and directories, and every file the engine reads is at most 1 MiB.

## Manifest

Trimmed from [examples/minimal-pack](https://github.com/Lartweib/dotai/tree/main/examples/minimal-pack):

```yaml
schema: dotai.pack/v1
name: minimal-pack
version: 0.1.0
description: A minimal example pack for the dotai engine.
author: dotai examples
engine: ">=0.1.0"
rulesync: 43.12.0
harnesses: [claudecode, antigravity-cli, opencode]

profiles:
  web:
    path: profiles/web
    description: Web projects with a JavaScript toolchain.
    hints: [package.json]

variants:
  standalone:
    path: variants/standalone
    default: true
  tmux:
    path: variants/tmux
    detect: { command: tmux }
```

| Key | Required | Meaning |
|---|---|---|
| `schema` | yes | The format version, `dotai.pack/v1`. |
| `name`, `version` | yes | The pack's display name and its version. A local pack's identity is `local/<name>`. |
| `description`, `author` | no | What the pack is and who makes it, as plain strings. dotai copies them into the plugin manifest it writes for a mod. |
| `engine` | yes | The range of dotai versions the pack supports, such as `">=0.1.0"`. |
| `rulesync` | yes | The exact rulesync version the pack was tested with. |
| `harnesses` | yes | The agents the pack is compatible with: `claudecode`, `antigravity-cli`, `opencode`. |
| `requires` | no | The harnesses the pack cannot do without, taken from `harnesses`. An install where one is missing stops before writing anything. |
| `profiles.<name>` | no | `path` and `description` are required: the profiling skill lists the description. `hints` are globs that are evidence for the skill, never proof. `mods` names the mods the profile installs. |
| `variants.<name>` | no | `path` is required. `default: true` marks the variant used when nothing else picks one; exactly one variant sets it. `detect.command` preselects the variant when that command is on `PATH`. `shared-skills: true` makes `~/.agents/skills` visible in its isolated install. |
| `onboarding.custom` | no | A skill or subagent in the base or a variant that replaces dotai's own onboarding. |

`base/` is implicit and always applied.

## Mods

A mod is a Claude Code plugin with a hooks module, kept in `mods/<mod>/` and named by a profile. Mods are always project-scoped, so the base and the variants carry none. A project apply installs one for Claude Code only, at `.claude/skills/<mod>/`, and Claude Code loads it from version 2.1.287. Agy and OpenCode have no mods.

## Settings and per-agent models

`dotai/settings.yaml` holds one block per agent, keyed by its pack id, merged as is into that agent's settings file. A subagent declares its default model in its own frontmatter, in per-target blocks (`claudecode:`, `antigravity-cli:`, `opencode:`), and uses aliases rather than exact model ids where the agent has them: `haiku`, `sonnet` and `opus` in Claude Code, `inherit`, `flash` and `pro` in agy. OpenCode takes a provider and model id, such as `anthropic/claude-sonnet-4-5`. A `dotai:` frontmatter block holds what the renderer cannot express, such as `overrides: true`.

## Paths in a pack

Files in a layer can use path variables that dotai fills in while staging: `${DOTAI_TOOLS}` and `${DOTAI_PROJECT_TOOLS}` for the tools directories, and `${DOTAI_HOME}` for your home directory. A setting or a hook runs a script from `dotai/tools/` with `${DOTAI_TOOL:<name>}`, which becomes the right command for each OS: a pack ships both `<name>.sh` and `<name>.ps1`.

## dotai and rulesync

dotai renders packs with [rulesync](https://github.com/dyoshikawa/rulesync), and a pack's layers use the rulesync layout. rulesync on its own generates each agent's files from one source. dotai adds:

- **Pinned rendering.** Each pack names its rulesync version. dotai downloads it once and checks it against checksums embedded in the engine. dotai also renders per-agent settings, tools and their path variables.
- **Plans.** Every file and settings key is shown before it is written, with `--dry-run` and `--json`.
- **Backups, a journal and restore.** A backup before every write, a journal and a rollback on failure, and `dotai restore` to undo an install.
- **Isolated installs.** An install under `~/.dotai/isolated/` that leaves your own agent configuration as it is, launched with `dotai run`.
- **Project profiles kept out of git.** Local, untracked files listed in `.git/info/exclude`, undone with `dotai restore --project`.
- **`dotai doctor`.** A report of what changed outside dotai since it wrote it.
- **A web UI.** The same use cases on `127.0.0.1`, each action shown as its plan first.

See [Packs](/docs/guides/packs/) to create or add one.
