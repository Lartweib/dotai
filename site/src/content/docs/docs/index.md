---
title: Documentation
description: Install dotai, read its plan before it writes anything, and keep the setup of Claude Code, Antigravity CLI and OpenCode in layers.
template: splash
hero:
  title: Every change, shown before it is made
  tagline: dotai keeps the rules, skills, hooks and settings of Claude Code, Antigravity CLI and OpenCode in one pack, laid out in layers. Install it next to your own setup, read the plan, and undo it with one command.
  actions:
    - text: Run it for the first time
      link: /docs/getting-started/first-run/
      variant: primary
    - text: How the layers work
      link: /docs/concepts/layers/
      variant: secondary
---

## Your first install

1. **Install the program.** One command, above, for Linux, macOS or Windows. [Other ways to install](/docs/getting-started/install/) are a release archive and `go install`.

2. **Make a pack and read its plan.** A pack is the content dotai installs. A dry run lists every file and key it would write, and writes nothing, apart from downloading rulesync.

   ```sh
   dotai pack new my-pack --name my-pack --harness claudecode --profile web:"Web projects"
   dotai install my-pack --mode isolated --dry-run
   ```

3. **Install it isolated, and run your agent against it.** The files go under `~/.dotai/isolated/`. Your own configuration is not touched.

   ```sh
   dotai install my-pack --mode isolated
   dotai run claudecode
   ```

4. **Undo it.** Every file dotai replaced was copied into a backup first.

   ```sh
   dotai restore
   ```

[First run](/docs/getting-started/first-run/) walks through the same steps with the output.

## Three layers

Each layer has the same shape. dotai merges them in order, and an item with the same name in two layers is an error unless a variant declares the override.

<div class="layer-cards">
<a class="layer-card" data-layer="base" href="/docs/concepts/layers/#order-and-merging"><span class="layer-chip" data-layer="base">base</span><strong>What always holds</strong><span>Rules, skills and subagents you use everywhere. Installed once per machine.</span></a>
<a class="layer-card" data-layer="variant" href="/docs/concepts/layers/#variants"><span class="layer-chip" data-layer="variant">variant</span><strong>What changes with the machine</strong><span>Defined by the pack author, such as <code>personal</code> and <code>work</code>. You pick one per machine.</span></a>
<a class="layer-card" data-layer="profile" href="/docs/guides/profiles/"><span class="layer-chip" data-layer="profile">profile</span><strong>What a project asks for</strong><span>Zero or more per project, written to files git ignores. <code>dotai apply</code> adds them.</span></a>
</div>

## Where to go next

<div class="home-cols">
<div>
<h3>Guides</h3>
<ul>
<li><a href="/docs/guides/profiles/">Profiles</a><span>Apply one to a project</span></li>
<li><a href="/docs/guides/packs/">Packs</a><span>Create, add, update, share</span></li>
<li><a href="/docs/guides/agents/">Agents</a><span>What each one receives</span></li>
<li><a href="/docs/guides/safety/">Safety and hooks</a><span>Dry runs, backups, restore</span></li>
<li><a href="/docs/guides/ui/">The web UI</a><span>The same tool in a browser</span></li>
<li><a href="/docs/guides/updating/">Updating</a><span>dotai, packs, installs</span></li>
<li><a href="/docs/guides/troubleshooting/">Troubleshooting</a><span>When dotai stops</span></li>
<li><a href="/docs/guides/uninstall/">Uninstall</a><span>Undo it, then remove it</span></li>
</ul>
</div>
<div>
<h3>Concepts</h3>
<ul>
<li><a href="/docs/concepts/layers/">Layers</a><span>Base, variant, profiles</span></li>
<li><a href="/docs/concepts/pack/">The pack</a><span>Layout, manifest, rulesync</span></li>
<li><a href="/docs/concepts/profiles/">Profiles and scopes</a><span>User and project scope</span></li>
<li><a href="/docs/concepts/safety-model/">The safety model</a><span>Plan, backup, journal, restore</span></li>
<li><a href="/docs/concepts/where-dotai-writes/">What dotai writes where</a><span>Every path it touches</span></li>
</ul>
</div>
<div>
<h3>Reference</h3>
<ul>
<li><a href="/docs/reference/">Command reference</a><span>Every command and flag</span></li>
<li><a href="/docs/getting-started/doctor/">dotai doctor</a><span>What changed outside dotai</span></li>
<li><a href="/docs/changelog/">Changelog</a><span>What each release changed</span></li>
</ul>
</div>
</div>
