---
title: Layers
description: The base, the variant and the profiles, and how dotai merges them.
sidebar:
  order: 1
---

dotai arranges your agent configuration in layers. Each layer has the same shape, and each answers a different question.

| Layer | Question it answers | How many | Where it lands |
|---|---|---|---|
| <span class="layer-chip" data-layer="base">base</span> | What is always true? Rules, skills and subagents you use everywhere. | Always applied | User scope |
| <span class="layer-chip" data-layer="variant">variant</span> | What changes with the machine? A pack author defines them, for example `personal` and `work`. | One per machine | User scope |
| <span class="layer-chip" data-layer="profile">profile</span> | What does this project ask for? | Zero or more per project | Project scope, in files git ignores |

You pick a variant once per machine and it stays. You apply profiles with `dotai apply --profile web`, and they combine.

## Same shape everywhere

Every layer holds the same paths, and may omit any of them:

| Path | Content |
|---|---|
| `.rulesync/` | `rules/*.md`, `commands/*.md`, `subagents/**/*.md`, `skills/<name>/SKILL.md`, `mcp.jsonc`, `hooks.jsonc`, `permissions.jsonc` |
| `dotai/settings.yaml` | Settings the rendering step does not cover: `statusLine`, `env`, model defaults |
| `dotai/tools/` | Scripts, binaries and config files the layer installs |

## Order and merging

The order is base, variant, then profiles. Profiles are peers and have no order among themselves. Nothing is overwritten silently: every merge is a safe union, a declared override, or an error.

| Element | Rule |
|---|---|
| Skills, subagents, commands, rules, MCP servers | One name, one owner. The same name in two layers is an error, unless a variant declares `dotai: { overrides: true }` to replace the base's item. A profile never overrides an item of the base or a variant, and two profiles never override each other. |
| Lists: permissions, hooks per event | Union in layer order without duplicates. A later layer cannot remove or change an entry. |
| Single values: `statusLine`, an `env` variable, the default model | A later layer may replace a value only if it declares the override. The same key in two profiles is an error. |
| Root rule (`CLAUDE.md` or `AGENTS.md`) | Only the base provides it, exactly once, and no layer overrides it. Profiles and variants add named, non-root rules. |

The name of an item comes from its path, not from its frontmatter: the file stem for rules, commands and subagents, and the directory for skills. Names that differ only by case are a conflict.

The rules also hold across scopes: an item in a profile with the same name as one in the base or the variant is always an error, because agents resolve that conflict differently.

`dotai validate` checks all of this before anything is installed.

## Variants

A pack can declare variants for the places you work on. Exactly one is the default, used when nothing is chosen, recorded or detected. A variant can carry a `detect` rule, such as "this command is on `PATH`", that preselects it. `dotai install --variant <name>` chooses one; a reinstall keeps the variant the install state records.

A variant may set `shared-skills: true`, which makes your shared skills folder, `~/.agents/skills`, visible in the isolated install of that variant. By default only the pack's content is visible.

Continue with [The pack](/docs/concepts/pack/) and [Profiles and scopes](/docs/concepts/profiles/).
