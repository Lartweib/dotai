---
title: Profiles and scopes
description: User scope and project scope, and why profiles never touch what your team commits.
sidebar:
  order: 3
---

dotai writes to two scopes.

| Layers | Scope | When |
|---|---|---|
| Base and the chosen variant | User level, in each agent | Once per machine: `dotai install` |
| Profiles | Project level, in local files excluded from git: `.claude/`, `.agents/`, `.opencode/` | Once per project: `dotai apply --profile ...` |

## User scope

`dotai install` puts the base and one variant into each agent's user configuration. By default that is an isolated directory, `~/.dotai/isolated/`, so it can live next to your working setup. See [The safety model](/docs/concepts/safety-model/).

## Project scope

`dotai apply` puts profiles into one project, in the top of its git worktree. The files are local and untracked:

- Each agent's files go to local targets such as `.claude/settings.local.json`, never to files a team commits.
- Every file created is listed in `.git/info/exclude`, so `git status` stays clean.
- `.dotai/` in the project holds a marker of the pack, variant and profiles applied. dotai never trusts it for ownership; its own record lives under `~/.dotai/projects/<project id>/record.json`, outside the project, so cleaning the worktree does not lose it.
- `.dotai/config.yaml` belongs to you and the pack. The engine never writes it, but `dotai restore --project` removes the whole `.dotai/` folder, that file included, after copying it into a backup.

## What a profile is for

Profiles are flat and combinable: a project has zero or more of them (for example `--profile web,astro-cloudflare`), and there are no sub-profiles. A stack-specific profile exists when the stack repeats across projects. What is specific to one project goes in that project's own rules.

Profiles are proposed by dotai's profiling skill after it analyzes the project and asks you, or chosen by hand. The engine never picks one. A profile's `hints` are evidence for that skill, never proof.

## Choosing and recording

The project records its profiles, and the onboarding records a fingerprint of the repository, so later sessions do not ask again. The fingerprint is a digest of the installed pack's identity and revision, the names of its profiles, and the profiles whose hints match a tracked file. When one of those changes, the session-start hook says the profiles may no longer fit. See [Safety and hooks](/docs/guides/safety/#the-session-start-hook).

## Same-name items

An item in a profile with the same name as one in the base or the variant is always an error, because agents resolve that conflict differently. The one exception is an MCP server a profile defines exactly as the user scope does: it is staged at user level only and dropped from the project scope, so a project copy never goes stale.

To apply profiles, see [Profiles](/docs/guides/profiles/).
