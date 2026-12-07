---
title: First run
description: Create a pack, read its plan, install it isolated, launch an agent against it and open the UI.
sidebar:
  order: 2
---

You will create a pack, check it, read what an install would do, install it isolated, launch an agent against it, and open the UI. None of it touches your own agent configuration.

The example uses Claude Code. Use the agent you have instead (`claudecode`, `antigravity-cli` or `opencode`); it must already be installed. The first install downloads the pinned rulesync once and verifies its checksum.

```sh
dotai pack new my-pack --name my-pack --harness claudecode --profile web:"Web projects"
dotai validate my-pack
dotai install my-pack --mode isolated --dry-run   # then again without --dry-run
dotai run claudecode
dotai ui
```

## What each step does

- `dotai pack new` writes dotai's template, one commented example of each file a pack holds, and adds the pack to the registry. Edit the examples: a file left as the template wrote it is flagged `template-unchanged`, and `install` asks before installing it.
- `dotai validate` checks the pack's structure and its merge rules.
- `dotai install --mode isolated` installs under `~/.dotai/isolated/`, never into your own agent configuration. `dotai restore` undoes it.
- `dotai run claudecode` launches Claude Code against the isolated install. Pass the agent's own arguments after `--`.
- `dotai ui` serves the [web UI](/docs/guides/ui/) on `127.0.0.1`.

`dotai install` manages the pack's `harnesses` that are installed on your machine, or those you name with `--harness`. A harness listed in the pack's `requires` that is missing stops the install. See [Agents](/docs/guides/agents/).

## Read the plan first

A dry run shows every file and key an install would write, and writes nothing but the rulesync cache. This is the plan for the example pack in the repository on a machine with all three agents, trimmed. Paths are shortened to `~`, and the hook line holds the absolute path of your dotai:

```text
$ dotai install examples/minimal-pack --mode isolated --dry-run
Install plan · minimal-pack 0.1.0 · variant standalone · mode isolated
root: ~/.dotai/isolated

claudecode · partial isolation · needs a new login
  config: ~/.claude (missing)
  CLAUDE_CONFIG_DIR=~/.dotai/isolated/claude
  leaks: credentials live in the configuration directory, so you must log in again

...

claudecode
  create     ~/.dotai/isolated/claude/CLAUDE.md
  create     ~/.dotai/isolated/claude/agents/reviewer.md
  create     ~/.dotai/isolated/claude/rules/standalone.md
  create     ~/.dotai/isolated/claude/settings.json
             keys: create $schema, create claudeMdExcludes, create hooks.SessionStart[startup]: "/home/you/.local/bin/dotai" onboarding hook --harness claudecode, create model, create permissions
  create     ~/.dotai/isolated/claude/skills/commit-message/SKILL.md
  create     ~/.dotai/isolated/claude/skills/dotai-profiles/SKILL.md

...

22 create, 0 replace, 0 remove, 0 unchanged · dry run, nothing was written
```

The line under each agent's name says how far its isolation goes and whether you keep your login. With `--harness claudecode` the total is 8: the six Claude Code files and two tools.

Install again without `--dry-run` when the plan looks right. Before the first write, every file that would be replaced or removed is copied into a backup under `~/.dotai/backups`.

### Installing from a script

On a terminal, an install that includes unedited template files asks once, after the plan. Without a terminal, in a script or in CI, it refuses instead and writes nothing:

```text wrap
Error: the install would install 12 example files of dotai's pack template, unchanged (...); the install wrote nothing: run it again with --yes to accept what the plan asks to confirm, after reading it
```

Read the plan, then add `--yes`. `dotai apply` behaves the same way. The cleaner fix is to edit or delete the example files, because a changed file needs no consent.

## Apply a profile to a project

The install above put the base and a variant in the isolated user scope. To add a profile to one project, run this from the project's directory:

```sh
dotai apply --profile web --dry-run
dotai apply --profile web
```

The files go to local targets that git does not track, and dotai lists them in `.git/info/exclude`. `dotai restore --project` undoes the apply. See [Profiles](/docs/guides/profiles/).

## Undo

```sh
dotai restore            # the last install
dotai restore --project  # the profiles applied to the project in the current directory
```

## Next

- [Check your setup with `dotai doctor`](/docs/getting-started/doctor/).
- Learn the idea behind the commands: [Layers](/docs/concepts/layers/).
- If something stops with an error, see [Troubleshooting](/docs/guides/troubleshooting/).
