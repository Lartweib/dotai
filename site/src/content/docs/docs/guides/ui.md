---
title: The web UI
description: Open dotai with an interface. See the plan, install, apply and restore from the browser.
sidebar:
  order: 5
---

`dotai ui` serves the same use cases as the command line, on your own machine.

```sh
dotai ui
dotai ui --port 8420 --no-open
```

It listens on `127.0.0.1`, on a free port unless `--port` names one, prints its address, and opens it in your browser unless you pass `--no-open`. It runs until you press Ctrl+C. With `--json` it prints one envelope whose data has the URL, once it listens.

![The dotai web UI, Home board](../../../../assets/docs/ui-home.png)

## What you can do

The UI shows the state, the backups, the plans and `doctor`, and installs, applies, restores and fixes. Each action runs only as the plan it showed first, so what you see is what is written. It also shows your pack registry, adds a pack from GitHub, reviews a pack update, and has a wizard, Create a pack, with the same answers as `dotai pack new`. Choose which agents to manage in its harness step.

A plan, as with `--dry-run`, fetches rulesync into the cache, stages into a temporary directory and runs git in the project.

## Safety of the local server

- The address carries a one-time code, good for two minutes, that the page trades for the session token of this run. Open it once; restart `dotai ui` for a new one.
- Every request must name the server by `127.0.0.1` or `localhost` and come from its own page.
- Only the actions write in your home directory or in a project: install, apply, restore, project restore and `doctor --fix`.

## Terminal or browser

Both do the same thing. Use the terminal in scripts and over SSH; use the UI when you want to read a plan on a page and install or restore with a click.
