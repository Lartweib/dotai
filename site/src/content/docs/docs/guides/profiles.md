---
title: Profiles
description: Apply a profile to one project, in local files git does not track, and undo it.
sidebar:
  order: 1
---

A profile is what one kind of project asks for: a web stack, a game engine, a docs repository. A pack declares its profiles, and you apply the ones a project needs. For the idea behind them, see [Profiles and scopes](/docs/concepts/profiles/).

## Apply

Run these from the project's directory. dotai uses the top of its git worktree.

```sh
dotai apply --profile web --dry-run
dotai apply --profile web
dotai apply --profile web,astro-cloudflare
```

- Profiles are flat and combinable: a project has zero or more of them, comma-separated. There are no sub-profiles.
- Without a path, `dotai apply` uses the pack the install state records. Pass a pack's path to use another.
- Without `--variant`, the variant the install state records, or the pack's default, is checked against the profiles.
- `--dry-run` prints the plan and writes nothing.

## Where the files go

Each agent's files go to local targets, such as `.claude/settings.local.json`, `.claude/`, `.agents/` or `.opencode/`, never to files a team commits. Specifically:

- An item whose target git tracks is skipped and named in the plan.
- Every file created is listed in `.git/info/exclude`. Outside a git repository the entries are pending, and [`dotai doctor --fix`](/docs/getting-started/doctor/) writes them once the project is in one.
- Claude Code's MCP servers for the project become keys of its `.claude.json`.
- The plan warns about an agent with no local place for something, and about items with the same name as a user-level item.
- dotai refuses the home directory and a filesystem root.

Your repository stays clean: `git status` shows nothing new.

## Files you already have

Files and keys dotai does not own, or that changed since it wrote them, are overwritten only with your consent. On a terminal you are asked once, after the plan. Without a terminal, and with `--json`, the apply is refused unless you pass `--yes`. A backup keeps what the apply overwrites.

A pack file that is still an unedited example of dotai's template is installed only with the same consent.

## Undo

```sh
dotai restore --project
```

This deletes every file dotai created in the project, puts back every file it overwrote from the backup of the apply, gives each key it set the value it had before the first apply, removes its block from `.git/info/exclude`, and removes its MCP servers from the `.claude.json` Claude Code reads. `.dotai/`, the pack's own files included, goes into a new backup.

## Let the agent propose profiles

`dotai install` adds a profiling skill and a session-start hook to your user scope. In a repository that is not set up yet, the hook adds one short line, and the agent can analyze the project, propose profiles from the pack, show `dotai apply --profile ... --dry-run`, and apply only after you approve. If you want no profiles in a repository, the agent runs `dotai onboarding dismiss` and sessions stop asking. See [Safety and hooks](/docs/guides/safety/#the-session-start-hook).
