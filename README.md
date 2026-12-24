<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-mark-dark.svg">
  <img src="docs/images/logo-mark.svg" alt="" width="72">
</picture>

<h1>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-wordmark-dark.svg">
  <img src="docs/images/logo-wordmark-light.svg" alt="dotai" width="160">
</picture>
</h1>

**Configure once. Adjust per project.**

dotai keeps the rules, skills and settings of Claude Code, Antigravity CLI and OpenCode in layers, so one setup follows you across machines and projects.

[![CI](https://github.com/lartweib/dotai/actions/workflows/ci.yml/badge.svg)](https://github.com/lartweib/dotai/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/lartweib/dotai)](https://github.com/lartweib/dotai/releases)
[![License: MIT](https://img.shields.io/github/license/lartweib/dotai)](LICENSE)

[Website](https://dotai.lartweib.com) · [Documentation](https://dotai.lartweib.com/docs/) · [Español](https://dotai.lartweib.com/es/)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/converge-dark.svg">
  <img src="docs/images/converge-light.svg" alt="Animation comparing setups without and with dotai. Without dotai, a work machine and a personal machine each keep their own instruction, reviewer agent and settings files for Claude Code, Antigravity CLI and OpenCode, joined by a tangle of copy lines, and some copies have drifted. The file names then fly into one pack, my-pack, a stack of three plates labelled base/, variants/ (work, personal) and profiles/ (web), and lines run from it to one card per agent listing its files. Caption: One pack. dotai writes the rest." width="800">
</picture>

</div>

## What it does

Each AI coding agent keeps its rules, agents, skills, hooks, MCP servers and settings in its own files and formats. A setup you care about drifts apart across tools and machines, and trying a new one means hand-editing configuration you cannot easily undo.

dotai keeps that setup in one place, a **pack**, and renders it for each agent in three layers:

- **Base:** what you use everywhere. `dotai install`
- **Variant:** one per machine, defined by the pack, such as `personal` or `work`. `dotai install --variant work`
- **Profile:** one per project, written to files git does not track. `dotai apply --profile web`

They apply in that order. A variant replaces a base item only where it declares it, and a profile never replaces anything.

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/layers-dark.svg">
  <img src="docs/images/layers-light.svg" alt="Three layers become one setup. A base card, a variant card for the machine and a profile card for the project appear one after the other and are stacked. Then they merge into one sheet, What your agent sees in demo-app, where each line keeps the colour of its layer (teal for the base, brown for the variant, plum for the profile) and the variant's reviewer and model lines replace the base's." width="800">
</picture>

</div>

## Install

```sh
# Linux and macOS
curl -fsSL https://raw.githubusercontent.com/Lartweib/dotai/main/install.sh | sh
```

```powershell
# Windows, in PowerShell
irm https://raw.githubusercontent.com/Lartweib/dotai/main/install.ps1 | iex
```

```sh
# From source, with Go 1.26 or later
go install github.com/lartweib/dotai/cmd/dotai@latest
```

[Installing dotai](https://dotai.lartweib.com/docs/getting-started/install/) covers what the scripts change on `PATH`, their options, reading a script before you run it, and installing a release archive by hand with its checksum and attestation.

## First run

```sh
dotai pack new my-pack --name my-pack --harness claudecode --profile web:"Web projects"
dotai validate my-pack
dotai install my-pack --mode isolated --dry-run   # then again without --dry-run
dotai run claudecode
dotai ui
```

This creates a pack, checks it, shows what an install would do, installs it apart from your own configuration, launches Claude Code against it and opens the web UI. The [first run guide](https://dotai.lartweib.com/docs/getting-started/first-run/) explains each step and shows a real plan. `dotai <command> --help` describes each command in full.

## Safe to try

- **A plan before every write.** `--dry-run` prints each file and settings key an install would create, replace or remove, and writes nothing but the cache of the renderer it downloads.
- **A backup before every write.** Files that would be replaced or removed are copied to `~/.dotai/backups` first, and a failed install rolls back from there. Credentials are never backed up or removed.
- **Restore.** `dotai restore` undoes the last install, and `dotai restore --project` undoes the profiles applied to the project you are in.
- **An isolated install.** The default. The pack goes under `~/.dotai/isolated/`, apart from your own configuration, and `dotai run <agent>` launches the agent against it. Installing into your own configuration is a separate mode, `--mode replace`, that asks for consent first.

dotai owns only the settings keys the pack puts in a file, leaves a project file that git tracks alone, and never runs the hooks of a pack it fetched. [The safety model](https://dotai.lartweib.com/docs/concepts/safety-model/) has the details.

## Supported harnesses and platforms

| Harness | Pack id | Command | Status |
|---|---|---|---|
| Claude Code | `claudecode` | `claude` | Supported |
| Google Antigravity CLI (agy) | `antigravity-cli` | `agy` | Supported |
| OpenCode | `opencode` | `opencode` | Supported |

dotai runs on Windows (x64), Linux (x64, arm64) and macOS (x64, arm64). How each harness is isolated, and the behavior verified for each one, is in the [docs](https://dotai.lartweib.com/docs/guides/agents/) and the [Harness notes](docs/HARNESS-NOTES.md).

## Documentation

The [website](https://dotai.lartweib.com/docs/) has getting started, guides and concepts in English. Its landing page is also in [Spanish](https://dotai.lartweib.com/es/). In this repository:

- [Architecture](docs/ARCHITECTURE.md): how the engine works and the code map.
- [Pack format](docs/PACK-FORMAT.md): the pack contract.
- [CLI JSON output](docs/CLI-JSON.md): every command, its `--json` data, and the web UI API.
- [Harness notes](docs/HARNESS-NOTES.md): verified harness behavior.
- [Decision records](docs/decisions/README.md): why the engine is built this way.
- [Roadmap](docs/ROADMAP.md): what is done and what comes next.
- [Changelog](https://github.com/Lartweib/dotai/releases): the notes of each release.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues privately, as [SECURITY.md](SECURITY.md) describes.

## License

[MIT](LICENSE)
