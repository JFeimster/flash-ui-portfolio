# Flash UI Portfolio OS — Fast Beta Release (zero-polling)

## Execution contract
**Build → classify → stage intended files → push or PR → exit.** No Codex time is spent monitoring CI or Vercel.

1. Inspect the current Git branch, exact affected files, and relevant existing code. Preserve working infrastructure and avoid duplicate registries, audits or systems.
2. Implement task-specific changes. Identify **exact task-owned files**.
3. Invoke `pwsh -NoProfile -File scripts/codex-ship.ps1 -Title "Task title" -Paths @("path/to/file")`.
4. The shipping script determines risk from all branch commits and staged task files. **low/normal** routes directly to `main` through a non-force, fast-forward push; **high/critical** routes to a PR for later owner/ChatGPT-assisted merge.
5. **Do not run local tests by default.** The existing deterministic focused checks are available through `-RunLocalTests` only when explicitly requested. Independent GitHub Actions runs focused tests and publishes a post-push or PR release report.
6. Report exact files, commit SHA, direct-main or PR route, and CI/deployment as *pending*. End immediately, without monitoring.

## High-risk and protected
- High/critical: authentication/security, payment/lead delivery, GitHub workflows, Vercel/runtime config, import/ZIP safety, shared app/catalog/navigation/calc infrastructure, source assets in `sites/`, unfamiliar paths and existing release-policy critical areas.
- Preserve `data/site-registry.json` and `data/transferable-design-themes.json` byte-for-byte without explicit approval. Do not stage these via the beta ship script; preserve all original `sites/` assets and public URLs unless expressly authorized.
- Preserve asset ownership, licensing, distribution disclosures, idempotent ZIP importing, site source, existing UX variants and canonical status.
- Reject stale or divergent branches rather than forcing. Stage only listed task files; never repository-wide `git add -A`. Unrelated untracked files stay local.
- If the local branch is ahead of `main` with **high-risk committed work**, the entire candidate goes to PR, even when the latest edit is low-risk.
- A low-risk `main` push can deploy **before CI passes**; post-push CI is diagnostic, not a predeployment gate. If this tradeoff is unacceptable for a task, deliberately use a PR.

## No waiting or external side effects
- Never run `gh pr checks --watch`, `gh run watch`, loop over workflows, wait for Vercel, inspect dozens of live pages, or repeatedly narrate pending CI.
- Do not auto-merge high-risk PRs. User or ChatGPT reviews their checks and merges in a separate explicit request.
- No paid calls, deployment configuration changes, credentials, external lead delivery, provider activation, or destructive operations without specific authorization.
- Do not invent successful CI, merge, Vercel or production health.

## Repo-specific commands and sources
- `node scripts/release-risk.mjs --json`: classify local changes.
- `node scripts/codex-check.mjs`: targeted local syntax and Node tests (opt-in).
- `node --test tests/fast-release-os.test.mjs`: release policy tests (GitHub CI).
- `scripts/codex-ship.ps1`: release router.
- `data/site-registry.json` and `data/transferable-design-themes.json` remain canonical.
- Source static sites reside under `sites/`; independent apps are audited separately; Vercel production uses `main` only.

See [docs/fast-release-os.md](docs/fast-release-os.md) for release reporting and high-risk PR handoff.
