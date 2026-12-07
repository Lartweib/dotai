---
title: Uninstall
description: Undo what dotai installed, then remove the program, its folder and its cache.
sidebar:
  order: 8
---

dotai has no uninstall command. Removing it is two jobs: put your agents and projects back as they were, then delete what dotai leaves on the machine.

:::caution
Restore first. `dotai restore` needs the program and `~/.dotai/`, so once you delete either, dotai can no longer put your files back.
:::

## 1. Undo the profiles in your projects

`dotai doctor` lists the projects dotai has applied profiles to. In each one:

```sh
cd path/to/project
dotai restore --project
```

This deletes the files the apply created, puts back the ones it overwrote, removes dotai's block from `.git/info/exclude`, and removes the project's `.dotai/` folder after copying it into a backup.

## 2. Undo the installs

```sh
dotai restore
```

Each run undoes one install, newest first. Repeat it until it reports `removed, nothing dotai installed is left`, or name the oldest backup to undo them all at once: `dotai restore <backup-id>`, with an id from `~/.dotai/backups`. In replace mode this puts back what the install wiped.

If you edited a file dotai installed, `restore` stops and asks you to confirm. See [Troubleshooting](/docs/guides/troubleshooting/#a-file-changed-after-the-install).

## 3. Check

```sh
dotai doctor
```

It should say `nothing changed outside dotai`, with no state and no projects. Your agents are now as they were before dotai, apart from files the agents wrote themselves.

## 4. Delete what is left

| What | Where |
|---|---|
| The program | `~/.local/bin/dotai`, or `%LOCALAPPDATA%\Programs\dotai` on Windows. If you installed elsewhere, or with `go install`, the directory you chose, or `$GOBIN`. |
| The `PATH` entry | See below. |
| dotai's folder | `~/.dotai/`. It still holds the backups, the registry of your packs and the clones of packs added from GitHub. Packs added with `--dir` are not in it. |
| The cache | The rulesync binary, in `DOTAI_CACHE_DIR` or the `dotai` folder of your user cache directory. [What dotai writes where](/docs/concepts/where-dotai-writes/#the-cache) has the paths. |

Keep `~/.dotai/backups` if you might want to look at what was replaced. Nothing else in it is needed once the restores are done.

### The PATH entry

The install script only changed `PATH` when its directory was not on it already.

- On Linux and macOS it appended `# added by the dotai installer` and a line that exports the directory to the profile of your shell: `~/.zshrc` for zsh, `~/.bashrc` for bash (on macOS also the first of `~/.bash_profile`, `~/.bash_login` and `~/.profile` that exists, or `~/.bash_profile`), or `~/.config/fish/conf.d/dotai.fish` for fish. Delete those lines, or that file.
- On Windows it appended the directory to your user `Path`. Remove that entry in the environment variables of your account.
- If you installed with `--no-modify-path`, `DOTAI_NO_MODIFY_PATH=1` or `go install`, there is nothing to undo.

New terminals stop finding `dotai` once the entry is gone.

## What stays

The agents themselves, your logins, and everything you created by hand. The packs you wrote are plain folders that dotai never owned: delete them if you want.
