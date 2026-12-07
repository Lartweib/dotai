---
title: The safety model
description: Plan, backup, journal, restore, and isolated installs, and how dotai keeps a write reversible.
sidebar:
  order: 4
---

dotai is built so that trying a setup costs you nothing. Four ideas hold it up.

```text
pack  ->  render  ->  plan  ->  backup + journal  ->  your agents
          (rulesync)  --dry-run     dotai restore
                      stops here    to undo
```

## 1. A plan before every write

Every command that writes first builds a plan: each file and settings key it would create, replace or remove, each warning, and what still leaks from your own setup. `--dry-run` stops there. `--json` gives the same plan to scripts. The [web UI](/docs/guides/ui/) can only carry out an action as the plan it showed first.

## 2. A backup before every write

The backup is not optional. Before the first write, each file that is replaced or removed is copied into `~/.dotai/backups`. A journal tracks the install, so a failure rolls back from the backup. For a project apply, the backups live in `~/.dotai/projects/<project id>/backups/`, outside the project, so cleaning the worktree does not delete them.

Credentials are never backed up or removed.

## 3. Restore

`dotai restore` undoes an install from its backup, and `dotai restore --project` undoes a project apply. Both check every backup and file before writing anything, and treat a change made after the install as a conflict you must confirm. Whatever a restore overwrites goes into a new backup. [Safety and hooks](/docs/guides/safety/#restore) shows the commands.

## 4. Isolation and ownership

- **Isolated installs.** The default. The pack is installed under `~/.dotai/isolated/`, and `dotai run <agent>` launches the agent against it, so it coexists with your working configuration. Isolation is partial, and the plan names what still loads from your own setup.
- **Replace mode.** Resets an agent to a fresh install, then installs the pack in its own configuration. Every entry it wipes is moved into the backup first. It needs your consent and a closed agent.
- **Ownership by key.** In a settings file, dotai owns only the keys the pack puts there. The keys the agent writes stay. A key dotai owns that changed since is named, and not overwritten without consent.
- **Local project files.** Profiles are written to untracked files, listed in `.git/info/exclude`, so a team's repository is untouched.

## What dotai does not do

- It never runs a fetched pack's hooks.
- It does not change a tracked project file: an item whose target git tracks is skipped and named.
- It does not install over your configuration unless you choose replace mode.

`dotai doctor` closes the loop: it reports what changed outside dotai since it wrote your files. See [Check your setup](/docs/getting-started/doctor/).
