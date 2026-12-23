# Unreal Engine agent connection and integration plan

## Current state
The Juice Joint repository is a browser-first static app. It does not currently contain an Unreal `.uproject`, a running Unreal Editor, or a live Unreal MCP endpoint. The Unreal integration is therefore **not connected yet**. Keep the current web casino working while preparing a separate Unreal experience; do not replace the website with an Unreal project.

## Recommended setup
Use **Unreal Engine 5.9 + Unreal Assistant + Unreal MCP**. Epic documents Unreal MCP as an experimental local MCP server embedded in Unreal Editor. It can expose editor operations for actors, Blueprints, Widget Blueprints, materials, MetaSounds, Niagara, Sequencer, profiling, and automation. Experimental status means it must be supervised and must not be treated as a production release gate by itself.

### 1. Install and open Unreal
1. Install Unreal Engine 5.9 from the Epic Games Launcher.
2. Create or open a dedicated Unreal project for a future Midnight Lounge 3D environment. Keep it separate from this web repository until the integration architecture is approved.
3. In **Edit → Plugins**, verify **Unreal MCP**, **Unreal Assistant**, and **All Toolsets** are enabled; restart the editor if requested.
4. In **Edit → Editor Preferences → Agentic Workflows → Model Context Protocol**, verify Auto Start is enabled and the server is running at the default local endpoint: `http://127.0.0.1:8000/mcp`.
5. Keep the MCP endpoint bound to localhost. Epic notes the server has no authentication; do not expose port 8000 to the public internet or an untrusted network.

### 2. Connect an external coding agent
Unreal Assistant can launch a supported external agent through Agent Client Protocol (ACP). Choose one agent; do not install several just to experiment.

**Codex option**
- Install the Codex CLI and authenticate with the provider account that will run it.
- Install Epic's documented ACP adapter: `npm install -g @agentclientprotocol/codex-acp`.
- Authenticate the adapter with: `codex-acp cli login`.
- In Unreal Editor, open **Window → Unreal Assistant**.
- In **Edit → Editor Preferences → General → Unreal Assistant → External Agent**, select **Codex**, enable **Use External Agent**, and approve the connection.

**Claude Code option**
- Install Claude Code and authenticate with the provider account that will run it.
- Install Epic's documented ACP adapter: `npm install -g @agentclientprotocol/claude-agent-acp`.
- Authenticate with: `claude-agent-acp --cli auth login`.
- Select **Claude Code** in the same Unreal Assistant External Agent preferences and enable it.

**GitHub Copilot CLI option**
- Install and authenticate GitHub Copilot CLI.
- In Unreal Assistant, choose **Custom** and set command `copilot` with argument `--acp`, as described by Epic. Verify the installed CLI supports ACP before relying on it.

Do not put API keys, passwords, or login tokens in agent command fields, repository files, prompts, or screenshots.

### 3. Verify the connection
- Unreal Assistant must show the external agent as running/connected.
- Ask it to list available Unreal MCP tools and inspect the open project's current level.
- Ask for a read-only viewport screenshot and a no-op editor inspection before permitting edits.
- Confirm the agent can see the correct Unreal project and is not connected to another editor instance.
- Keep approval prompts enabled for destructive edits and asset imports.

## Integration direction for the Juice Joint
- Preserve the existing browser casino, wallet, game logic, and account flows.
- Treat Unreal as a separate 3D lounge/venue experience that can be opened from the website only after its hosting and performance path is proven.
- Evaluate Unreal 5.9's experimental WebAssembly/WebGPU target for a lightweight browser build, but benchmark desktop and mobile before choosing it.
- For higher-fidelity scenes, evaluate Pixel Streaming with a GPU-backed host and WebRTC. It streams the rendered Unreal session to the browser; it adds hosting, GPU, bandwidth, latency, and operational costs.
- Do not route virtual-credit wallet balances or game settlement through an experimental Unreal integration.
- Build a small proof of concept first: one lounge room, one camera path, one interactive UI widget, mobile input, and a measured performance budget.

## Hardware reality
Epic's current recommended UE5 development baseline is Windows 11, 32 GB RAM, and an 8 GB+ graphics card with DirectX 12. The older Toshiba A10/Radeon R6/4 GB laptop previously described is not a viable local UE5.9 development or Pixel Streaming host. Use a capable GPU workstation or a cloud GPU environment; do not waste time trying to force a full UE5 scene on that machine.

## Official references
- Unreal MCP: https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor
- External agents in Unreal Assistant: https://dev.epicgames.com/documentation/en-us/unreal-engine/run-external-ai-agents-in-the-unreal-assistant-panel-in-unreal-engine
- UE 5.9 announcement: https://www.unrealengine.com/news/unreal-engine-5-9-is-now-available
- Hardware requirements: https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-and-software-specifications-for-unreal-engine
- Pixel Streaming: https://dev.epicgames.com/documentation/en-us/unreal-engine/pixel-streaming-in-unreal-engine
