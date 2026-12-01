# Batch 29 — local implementation bundle (29A + 29B read-only foundation)

This is an **additive implementation bundle**, not an installed/deployed patch. It is designed to be applied to a *current checkout* of `JFeimster/flash-ui-portfolio`, because the execution environment could not clone the latest public GitHub repo (DNS unavailable). The older uploaded project ZIP is not used as a replacement source of truth.

## Implemented in bundle

- 12 independent product-type profiles, platform metadata, conditional questions, and backward mapping of five legacy modes.
- A new responsive five-stage UI mounted next to the existing Capability Factory. The prior interface remains accessible through **Classic builder**.
- Existing 25 product ideas, `?idea=<id>` prefill, four examples, and `?fundingIdea=<id>` routing continue through the new UI.
- Proposed-tool preservation, including the five named `autonomous-finops` tools.
- Data-driven artifact plan and generation: `VALIDATION.json`, `VALIDATION-REPORT.md`, `REQUIRED-SOURCE-AND-PERMISSIONS.md`, MCP scaffold, tool contracts, test plan, transport and permission documents.
- One OpenAI `plugin.json` for ChatGPT + Codex; no invented MCP connection, server source, credentials, or executed tests.
- Cross-platform draft-only overlays and blocked/missing states for Claude Code, OpenCode, PowerShell.
- Public read-only search adapter route for official MCP Registry and GitHub; skills.sh returns `requires-config` until verified OIDC auth is explicitly configured; local search and directory links work if backend is unavailable.
- Local-only export using the preexisting ZIP writer; no installation, publishing, external mutation, or financial account operations.

## Applying the patch

Use the sibling `apply_batch29.py` from the bundle against a fresh local clone (after reviewing the diff):

```bash
python3 apply_batch29.py /absolute/path/to/flash-ui-portfolio
node --test tests/capability-build-v3.test.mjs tests/capability-discovery-v3.test.mjs
```

The apply script copies only explicitly listed new files and changes the current Capability Factory HTML to reference new CSS/JS; it adds a read-only **Find similar** link to the idea detail renderer. It refuses to overwrite existing files or apply the HTML patch if the expected anchors are absent. **It does not commit, push or deploy.**

## Gaps / safety gates

- `mcp.json` is emitted only for operator-supplied actual running endpoint metadata; syntactic validity is not connectivity.
- Build-time reports are local deterministic checks, **not** a full remote versioned manifest schema validator and not a certification.
- Skills.sh authenticated search is not enabled. The API route always reports `requires-config` until a separately approved implementation verifies the OIDC token mechanism.
- Public GitHub search and MCP Registry adapters are coded, but **not live-tested against remote providers in this sandbox**. They require an authorized deployment to become reachable.
- This bundle has no external repository branch or PR. No production paths changed.
