---
title: Troubleshooting
description: The errors dotai gives when it stops on purpose, what each one means, and how to go on.
sidebar:
  order: 7
---

Most of dotai's errors are refusals: it stopped before writing anything, and the message says so. Find the start of your message below. When nothing here fits, `dotai doctor` shows what differs on disk from what dotai recorded.

## Example files with no terminal

```text wrap
the install would install 12 example files of dotai's pack template, unchanged (...); the install wrote nothing: run it again with --yes to accept what the plan asks to confirm, after reading it
```

The pack still has example files exactly as `dotai pack new` wrote them, and there is no terminal to ask you. Read the plan, then either edit or delete the examples, or add `--yes`. See [First run](/docs/getting-started/first-run/#installing-from-a-script).

## A file changed after the install

```text wrap
the file ~/.dotai/isolated/claude/CLAUDE.md was changed after dotai installed it, and the restore would overwrite or delete it: nothing was written; confirm the restore (--yes) to overwrite it, after it is copied into a new backup
```

You, or the agent, edited a file dotai owns. `dotai restore` will not overwrite it silently. Run `dotai restore --yes` to go on: the file is copied into a new backup first. To keep your edit, copy it out before.

An install stops on such a file too, until you move it away. `dotai doctor` lists it as `file-changed`.

## An agent is running

```text wrap
claudecode (claude 4120) is running, and the replace install would rewrite its configuration ...; the install wrote nothing: close claudecode, then run again; --ignore-running skips this check when dotai mistakes another program for a harness
```

A replace install, or the restore of one, would write files an agent rewrites while it runs, so it refuses. Close the agent and run the command again. If dotai mistook another program for the agent, pass `--ignore-running`. Which files count, per agent, is under [Replace mode](/docs/guides/safety/#replace-mode).

If dotai cannot list the processes, the message says so and gives the same two ways out.

## Another dotai is running

```text wrap
another dotai is running: ~/.dotai/lock exists ...; if no dotai is running, one that stopped left it there: remove it and try again
```

Every command that writes holds `~/.dotai/lock` while it works. If another dotai really is running, in another terminal or in `dotai ui`, wait for it. If none is, a crashed run left the file: delete `~/.dotai/lock`, then run `dotai doctor`. An interrupted install or apply shows there as `install-interrupted` or `apply-interrupted`, and the next install, apply or `restore --project` rolls it back.

## No pack, or no install state

```text wrap
apply needs the pack: name its directory, or install it first so that the install state records it
```

`dotai apply` without a path uses the pack the last install recorded. Nothing is recorded yet, or `dotai restore` removed it. Run `dotai install` first, or pass the pack's directory: `dotai apply ./my-pack --profile web`.

`dotai run` and `dotai restore` say `there is no install state` for the same reason: no install is left to launch or to undo.

## Apply in the home directory

```text wrap
~ is the home directory, where the project scope would overlap the user scope, so apply refuses it: run it in a project directory
```

Profiles are written into a project, and the home directory or a drive root is not one. Change into the project and run it again.

## Git is missing or too old

Applying a profile inside a git repository needs git, to find the files the repository tracks and never write to them. If it is not on `PATH`, install it, then plan again.

Adding or updating a pack from GitHub needs git 2.41 or later. With an older one, dotai says so and suggests cloning the pack yourself and adding it with `dotai pack add --dir <path>`.

## The rulesync download fails

The first plan or install downloads rulesync, a large file whose size dotai prints, into its cache and checks it against a checksum built into dotai. Later runs reuse it.

| Message | What to do |
|---|---|
| `cannot reach the release server, you may be offline or behind a proxy (set HTTPS_PROXY)` | Connect, or set `HTTPS_PROXY` for the shell that runs dotai. |
| `the proxy requires authentication` | Put the credentials in `HTTPS_PROXY`. |
| `the release server refused the download ...: rate limited, retry later` | Wait, then run it again. |
| `download stalled: no data received for 1m0s` | The connection went quiet. Run it again. |
| `checksum mismatch` | dotai will not use that file. Run `dotai rulesync fetch` to download it again. |

To fetch ahead of time, for example before going offline, run `dotai rulesync fetch ./my-pack`. The cache is `DOTAI_CACHE_DIR` when set, otherwise a `dotai` folder in your user cache directory; [What dotai writes where](/docs/concepts/where-dotai-writes/#the-cache) has the paths.

## The agent asks you to log in again

An isolated install gives the agent its own configuration directory, and an agent that keeps its login there starts without one. The plan names it: `needs a new login` under the agent, and a `leaks` line with the reason. Log in once inside the isolated install. See [Agents](/docs/guides/agents/#running-isolated).

## The session-start hook is stale

`dotai doctor` reports `onboarding-hook-stale` when the hook runs a dotai that is gone, as after a move or an upgrade. Run `dotai install` with the dotai you use to write the hook again.

## Doctor exits with 3

That is the documented code for "found something". Read the findings, which [Check your setup](/docs/getting-started/doctor/) explains. A script can use `dotai doctor --json`.
