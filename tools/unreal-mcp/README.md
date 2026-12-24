# GenOrca Unreal MCP

This directory is a Git submodule pinned to the upstream `GenOrca/unreal-mcp` repository. It is an optional Unreal Engine authoring toolchain for the separate Juice Joint City / Unreal workstream; it is not a runtime dependency of the browser casino.

- Upstream: https://github.com/GenOrca/unreal-mcp
- License: Apache-2.0 (upstream)
- Requirements documented upstream: Unreal Engine 5.6+, Python 3.11+, and `uv`.
- The upstream repository contains the Unreal Editor plugin, MCP server, sample project, and setup instructions.

## Clone / update

Clone this repository with submodules:

```bash
git clone --recurse-submodules https://github.com/Solomitch27/Myitchell-s-Juice-Joint.git
```

If the parent repository is already cloned:

```bash
git submodule update --init --recursive
```

Update to the latest upstream revision only when intentionally upgrading the toolchain:

```bash
git submodule update --remote tools/unreal-mcp
git add .gitmodules tools/unreal-mcp
git commit -m "chore: update GenOrca Unreal MCP"
```

## Important project boundary

The current Myitchell's Juice Joint repository is a static browser casino and does not contain an Unreal `.uproject`. The submodule is staged here as a pinned tool source for the separate Unreal project. To use it in an Unreal project, follow the upstream README and install the precompiled `UnrealMCPython` plugin matching that project's exact Unreal Engine version. Do not copy the plugin into the browser casino's runtime assets.

For a VS Code MCP client, the upstream README documents a server entry using `uv` and the absolute path to this submodule's `mcp-server` directory. Configure that path in the Unreal project's workspace after the Unreal project and local toolchain are available.
