---
title: Agents
description: What dotai writes for Claude Code, Antigravity CLI and OpenCode, and how each runs isolated.
sidebar:
  order: 3
---

One pack reaches every supported agent, each with its own files. dotai calls them harnesses in commands and in a pack's manifest.

| Agent | Pack id | Command | Isolated launch | Status |
|---|---|---|---|---|
| Claude Code | `claudecode` | `claude` | `CLAUDE_CONFIG_DIR` | Supported |
| Google Antigravity CLI (agy) | `antigravity-cli` | `agy` | `--gemini_dir` | Supported |
| OpenCode | `opencode` | `opencode` | `XDG_*` directories | Supported |

The verified behavior of each agent, with the version and OS it was checked on, is in [Harness notes](https://github.com/Lartweib/dotai/blob/main/docs/HARNESS-NOTES.md).

## Which agents an install manages

`dotai install` manages the pack's `harnesses` that are installed and supported, found by their command on `PATH` or their configuration directory (agy by its command only). Or it manages those you name:

```sh
dotai install my-pack --harness claudecode,opencode
```

A `--harness` choice is saved, and a plain install reuses it. A harness the pack lists in `requires` that is missing, or left out of the selection, stops the install before anything is written. Any other is skipped with a note.

dotai never selects a preview harness by default: you name it with `--harness` or tick it in the web UI, and the plan warns `harness-preview`. All three agents are supported now, so the rule has nothing to apply to today.

## Running isolated

`dotai run` launches an agent against its isolated install:

```sh
dotai run claudecode
dotai run opencode -- --help   # everything after -- goes to the agent
```

dotai points the agent at `~/.dotai/isolated/` with the variable or flag in the table, and keeps your terminal, current directory and the rest of the environment. Before launching it prints the isolation level, the login, and what your own setup still provides.

Isolation is partial for every agent: each install plan names what of your own setup still loads, such as a shared login. For example, Claude Code on Windows may need a new login in the isolated directory, and agy keeps its authentication in the OS keyring, shared with your own setup. Project-level files such as `CLAUDE.md`, `.claude/` or `.mcp.json` still load in every mode, because isolation covers user-level configuration only.

## Where profiles go

A project apply writes local files for each agent: `.claude/`, `.agents/` and `.opencode/`, listed in `.git/info/exclude`. Mods, which are Claude Code plugins with a hooks module, are installed for Claude Code only. For agy and OpenCode the plan warns `no-local-slot`.

## Per-agent settings

Each agent can have its own models and settings. A subagent declares its default model in per-target blocks in its frontmatter, and `dotai/settings.yaml` holds one block per agent, merged as is into that agent's settings file. See [The pack](/docs/concepts/pack/).
