---
title: Updating
description: Update dotai, update your packs, and know what a later install changes.
sidebar:
  order: 6
---

Three things can be updated, and each one is separate.

## dotai itself

Run the install script again. It installs the latest release over the old binary, after verifying its checksum:

```sh
curl -fsSL https://raw.githubusercontent.com/Lartweib/dotai/main/install.sh | sh
```

```powershell
irm https://raw.githubusercontent.com/Lartweib/dotai/main/install.ps1 | iex
```

To pin a release, pass `--version` or `DOTAI_VERSION` ([options](/docs/getting-started/install/#options)). If you installed with `go install`, run it again with `@latest`. Check the result with `dotai version`. What each release changed is in the [changelog](/docs/changelog/).

On Windows, close a running `dotai`, such as `dotai ui`, first.

After an upgrade, or if you moved the binary, the session-start hook may point at a binary that is gone. `dotai doctor` reports it as `onboarding-hook-stale`; run `dotai install` with the dotai you use to write it again.

## A pack

```sh
dotai pack update github.com/<owner>/<repo>
```

Before it replaces the clone, this shows what changed in everything that can run: hooks, MCP servers, permissions, settings, tools, mods, scripts, the manifest and any executable file. It changes nothing you have installed. The full list is in [Packs](/docs/guides/packs/#keep-it-up-to-date).

## Your installs and projects

After a new dotai or a new pack version, install and apply again to carry the change out:

```sh
dotai install my-pack --dry-run   # read what would change
dotai install my-pack
dotai apply --profile web         # in each project you want to update
```

What a later install does depends on the mode:

- **Isolated**: it writes the plan it shows, with a backup of anything it replaces.
- **Replace**: for an agent already installed that way, it only updates the pack there. It writes dotai's own files and keys, wipes nothing, and keeps what you added since. Pass `--reset` to reset the agent again, as the first replace install did.
- Without `--variant`, the variant the install state records is kept when the pack still declares it, so a reinstall never switches variants. If the recorded variant is gone, the pack's default applies, with a warning.

If an update is not what you wanted, `dotai restore` returns each file to how it was.
