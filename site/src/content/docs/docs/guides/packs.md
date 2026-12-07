---
title: Packs
description: Create a pack, add one from GitHub or a folder, validate it, and keep it up to date.
sidebar:
  order: 2
---

A pack is the content dotai installs: your rules, skills, agents, hooks and settings, organized in layers. The engine holds nothing personal. For what is inside one, see [The pack](/docs/concepts/pack/).

dotai keeps a registry of your packs in `~/.dotai/packs.json`. The [web UI](/docs/guides/ui/) shows it too.

## Create a pack

```sh
dotai pack new my-pack --name my-pack --harness claudecode --profile web:"Web projects"
```

- `--harness` lists the agents the pack is compatible with, comma-separated: `claudecode`, `antigravity-cli`, `opencode`. Without it, every supported one.
- `--require` lists those the pack cannot do without. None by default.
- `--profile <name>:<description>` adds a profile, in order. `--hint <profile>:<glob>` and `--mod <profile>:<mod>` add its hints and mods.
- `--answers <file>` reads the same answers from a YAML or JSON file.
- `--dry-run` prints the files, and the profiling skill dotai generates from the manifest, and writes nothing.

The directory must be new, or empty with an existing parent. dotai writes its template: one commented, harmless example of each file and folder a pack holds, so that a new pack is valid from the start. Then dotai adds it to the registry.

Edit the examples. A file left as the template wrote it is flagged `template-unchanged`: `dotai validate` and `dotai pack add` warn about it, and `install` and `apply` ask before installing it. Any change clears the warning.

For a complete small pack to read, see [examples/minimal-pack](https://github.com/Lartweib/dotai/tree/main/examples/minimal-pack) in the repository.

## Validate

```sh
dotai validate my-pack
dotai validate my-pack --variant standalone --profile web
```

It checks the pack's structure, then the merge rules. Without `--variant`, the base is checked with each variant; without `--profile`, all profiles are checked together.

## Add a pack from GitHub or a folder

```sh
dotai pack add https://github.com/<owner>/<repo>
dotai pack add https://github.com/<owner>/<repo> --ref latest
dotai pack add --dir ./my-pack
```

- A GitHub pack is fetched with the git on your `PATH` (2.41 or later) into `~/.dotai/packs/github.com/<owner>/<repo>`. Its identity is `github.com/<owner>/<repo>`.
- `--ref` is a tag, a branch, a full commit SHA, or `latest`: the highest release tag of the form `vX.Y.Z`, with no pre-release. Without `--ref`, the default branch is followed.
- `--dir` adds a local directory, which stays where it is. Its identity is `local/<name>`.
- A fetched pack never runs its hooks, and its `.gitattributes` has no effect. A link, a submodule, a `.git` path, or more than 10000 files or 64 MiB is refused.
- Nothing is registered unless every check passes, including the same validation as `dotai validate`.

## Keep it up to date

```sh
dotai pack list
dotai pack update github.com/<owner>/<repo>
```

`dotai pack update` fetches the recorded ref again and, before it replaces anything, shows a diff of everything in the pack that can run or change what runs:

- `dotai.yaml`, and everything under `mods/`.
- In every layer, `.rulesync/hooks.jsonc`, `.rulesync/mcp.jsonc`, `.rulesync/permissions.jsonc` and `dotai/settings.yaml`, and everything under `dotai/tools/`.
- The files in `.rulesync/skills/`, `commands/` and `subagents/` that are not Markdown, such as scripts.
- Any other file whose mode is executable.

Rules, skills and other Markdown are not in the diff. Once you confirm, or with `--yes`, the new clone replaces the old one, and the old one is put back if anything fails. A pack added with `--ref latest` moves to the highest release tag when it is newer.

Updating a pack changes nothing you have installed. Installs and projects change only when you run `dotai install` or `dotai apply` again.

## Share a pack

Push the pack to a GitHub repository with `dotai.yaml` at its root, and anyone can add it with `dotai pack add https://github.com/<owner>/<repo>`. To let people follow your releases with `--ref latest`, tag each one `vX.Y.Z`. Pre-release tags are ignored.

## Copy and remove

```sh
dotai pack copy ./some-pack ./my-edit   # a copy to edit; then dotai pack add --dir ./my-edit
dotai pack remove github.com/<owner>/<repo>
```

`dotai pack remove` deletes a git pack's clone. A local pack's directory is never touched.
