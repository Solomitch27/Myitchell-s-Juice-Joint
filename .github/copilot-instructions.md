# Copilot instructions

Read the repository-root `AGENTS.md` before making changes. Its product constraints and release gates are mandatory.

For this repository:
- No SVG files, inline SVG, SVG data URIs, or SVG references.
- Preserve existing Juice Joint artwork and working features.
- Fix the source of a defect; do not stack CSS overrides.
- Check every asset path against the tracked tree.
- Never merge or deploy without explicit user approval.
- Run the relevant Node, engine, smoke, and Playwright checks. Report exact outcomes and blockers; do not label pending tests green.
