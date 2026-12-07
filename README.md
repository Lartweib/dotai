<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-mark-dark.svg">
  <img src="docs/images/logo-mark.svg" alt="" width="96">
</picture>

<h1>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-wordmark-dark.svg">
  <img src="docs/images/logo-wordmark-light.svg" alt="dotai" width="200">
</picture>
</h1>

[![CI](https://github.com/lartweib/dotai/actions/workflows/ci.yml/badge.svg)](https://github.com/lartweib/dotai/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/lartweib/dotai)](LICENSE)
[![Go Reference](https://pkg.go.dev/badge/github.com/lartweib/dotai.svg)](https://pkg.go.dev/github.com/lartweib/dotai)
[![Go version](https://img.shields.io/github/go-mod/go-version/lartweib/dotai)](go.mod)
[![Release](https://img.shields.io/github/v/release/lartweib/dotai)](https://github.com/lartweib/dotai/releases)

</div>

One pack of agent configuration, rendered into Claude Code, Antigravity CLI and OpenCode, with every write planned, backed up and reversible.

Each AI coding harness keeps its rules, agents, skills, hooks, MCP servers and settings in its own files and formats, so a setup you care about drifts apart across tools and machines, and trying a new one means hand-editing configuration you cannot easily undo. dotai keeps that setup in one place, a **pack**, and renders it into Claude Code, Google Antigravity CLI (agy) and OpenCode, in layers: a base for everything, a variant for each machine, and profiles you apply per project, written to files git does not track. Every write is planned first, shown before it happens, backed up, and undone with `dotai restore`: an install can run isolated from your own configuration.

**Documentation: [dotai.lartweib.com](https://dotai.lartweib.com)** ([Español](https://dotai.lartweib.com/es/))

![The dotai web UI, Home board](docs/images/ui-home.png)

## Supported harnesses and platforms

| Harness | Pack id | Command | Status |
|---|---|---|---|
| Claude Code | `claudecode` | `claude` | Supported |
| Google Antigravity CLI (agy) | `antigravity-cli` | `agy` | Supported |
| OpenCode | `opencode` | `opencode` | Supported |

dotai runs on Windows (x64), Linux (x64, arm64) and macOS (x64, arm64). How each harness is isolated, and the behavior verified for each one, is in the [docs](https://dotai.lartweib.com/docs/guides/agents/) and the [Harness notes](docs/HARNESS-NOTES.md).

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

[Installing dotai](https://dotai.lartweib.com/docs/getting-started/install/) covers what the scripts change on `PATH`, their options, reading a script before running it, and installing a release archive by hand with its checksum and attestation.

## Quickstart

```sh
dotai pack new my-pack --name my-pack --harness claudecode --profile web:"Web projects"
dotai validate my-pack
dotai install my-pack --mode isolated --dry-run   # then again without --dry-run
dotai run claudecode
dotai ui
```

The [first run guide](https://dotai.lartweib.com/docs/getting-started/first-run/) explains each step and shows a real plan. `dotai <command> --help` describes each command in full.

## Docs

- [dotai.lartweib.com](https://dotai.lartweib.com): getting started, guides and concepts, in English (the landing page is also in Spanish).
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
