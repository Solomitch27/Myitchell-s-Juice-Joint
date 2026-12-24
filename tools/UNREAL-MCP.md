# GenOrca Unreal MCP

This is an optional Git submodule pinned to upstream `GenOrca/unreal-mcp`. It is intended for the separate Juice Joint City / Unreal workstream and is not a runtime dependency of the browser casino.

- Upstream: https://github.com/GenOrca/unreal-mcp
- Upstream license: Apache-2.0
- Upstream requirements: Unreal Engine 5.6+, Python 3.11+, and `uv`.
- The upstream repository includes the Unreal Editor plugin, MCP server, sample project, and setup instructions.

## Clone / update

Clone this repository with submodules:

```bash
git clone --recurse-submodules https://github.com/Solomitch27/Myitchell-s-Juice-Joint.git
```

For an existing clone:

```bash
git submodule update --init --recursive
```

Update upstream only when intentionally upgrading the toolchain:

```bash
git submodule update --remote tools/unreal-mcp
git add .gitmodules tools/unreal-mcp
git commit -m "chore: update GenOrca Unreal MCP"
```

## Project boundary

This repository is a static browser casino and does not contain an Unreal `.uproject`. The submodule is a pinned tool source for the separate Unreal project. Follow the upstream README and install the precompiled `UnrealMCPython` plugin matching the Unreal Engine version used by that project. Do not copy Unreal plugin files into the browser casino runtime.

The upstream README also documents the MCP client configuration using `uv` and the absolute path to this submodule's `mcp-server` directory. Configure that path in the Unreal project's workspace once the editor and local toolchain are installed.
