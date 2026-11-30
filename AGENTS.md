# Flash UI Portfolio OS — Codex Fast Release OS

## Primary operating model

Codex owns implementation, focused local validation, error repair, commit, push, PR creation, squash merge, and handoff to production. GitHub Actions are a fallback for changes classified as critical, not the default development loop. Vercel automatically deploys `main`.

Do not spend Codex time repeatedly opening live pages, installing browsers, waiting on Vercel, or monitoring routine CI. After merge, hand the release back to ChatGPT for live-site review when needed.

## Before editing

1. Inspect only the affected files, direct dependencies, relevant tests, `TASKS.md`, and `PROJECT_STATUS.md` when present.
2. Preserve existing architecture and reuse current catalog, asset graph, build queue, Component Vault, ZIP store, Distribution Factory, importer, and Vercel project.
3. Never create a second system merely to satisfy a batch label.

## Protected assets

- Keep `data/site-registry.json` and `data/transferable-design-themes.json` byte-for-byte unchanged unless the user explicitly authorizes those exact files.
- Preserve original `/sites/` assets and public routes unless the task explicitly requires a source repair.
- Do not expose secrets, commit credentials, fabricate integrations, or weaken archive/import protections.
- Do not infer live integrations, ownership, conversion success, revenue, deployment readiness, or external-site functionality from metadata or UI copy.

## Fast validation loop

Default verification is local and deterministic:

```powershell
node scripts/release-risk.mjs --json
node scripts/codex-check.mjs
```

`codex-check.mjs` runs `git diff --check`, syntax checks for changed JavaScript, and only focused Node tests mapped to changed areas. It intentionally does not install Chromium or browse live sites.

When a check fails: read the exact error, infer the smallest compatible fix, apply it, rerun the failing focused check, and continue. Do not ask the user unless the failure needs a new external credential, paid action, destructive migration, protected-file authorization, or an ambiguous product decision.

Do not stop merely because the first test run fails.

## Release risk

- **low** — docs, tests, isolated additive metadata. Local checks only.
- **normal** — isolated UI/assets or non-critical shared code. Local focused checks only.
- **high** — package/runtime/calculation/component/distribution core. Local focused checks; browser QA only when the classifier requests it.
- **critical** — deployment config, route-generation contracts, protected registries, import safety, lead-delivery/security boundaries, or workflow infrastructure. Run the manual `Critical Release Gate` before merge.

Browser testing is not a default release gate. Trigger it only when `scripts/release-risk.mjs` returns a browser suite or a focused failure cannot be reproduced without a browser.

## Ship automatically

Use:

```powershell
pwsh -NoProfile -File scripts/codex-ship.ps1 -Title "<concise PR title>"
```

The ship script runs risk/focused checks, commits, pushes, opens a PR, runs the one critical gate only when needed, squash-merges, verifies the actual GitHub merge SHA, and refreshes `origin/main`. It fast-forwards local `main` only when a clean, available checkout permits it; local synchronization warnings do not invalidate confirmed remote publication. It does not inspect production pages or wait on Vercel.

Wait for required checks. If GitHub refuses the merge because a required check failed or is unavailable, inspect the exact blocker and stop rather than bypass branch protection or retry remote mutations blindly.

## Production handoff

`vercel.json` deploys `main` only. A successful merge is the deployment trigger.

After merge report PR URL, merge SHA, risk class, focused checks, critical-gate result, affected routes/features, and real blockers. Do not perform routine live-browser review; ChatGPT handles post-release GitHub/Vercel/live-asset review when needed.

## Existing product rules

- Portfolio-owned interfaces use the established Flash UI / Voltage system unless the task specifies another existing theme.
- Imported sites and theme previews retain their original designs.
- Keep imports transactional and idempotent; never overwrite an existing destination or delete a source export.
- Keep external provider actions unconfigured until real contracts and authorization exist.
- Generated plugin/MCP/agent artifacts remain labeled scaffold vs operational.
- Continue from the latest implementation. Do not restart completed audits or recreate shipped infrastructure.
