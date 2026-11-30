# Flash UI Portfolio OS — Fast Beta Release (zero-polling)

## Execution contract
**Build → classify → stage intended files → push or PR → exit.** No Codex time is spent monitoring CI or Vercel.

1. Inspect the current Git branch, exact affected files, and relevant existing code. Preserve working infrastructure and avoid duplicate registries, audits or systems.
2. Implement task-specific changes. Identify **exact task-owned files**.
3. Invoke `pwsh -NoProfile -File scripts/codex-ship.ps1 -Title "Task title" -Paths @("path/to/file")`.
4. The shipping script determines risk from all branch commits and staged task files. **low/normal** routes directly to `main` through a non-force, fast-forward push; **high/critical** routes to a PR for later owner/ChatGPT-assisted merge.
5. **Do not run local tests by default.** The existing deterministic focused checks are available through `-RunLocalTests` only when explicitly requested. Independent GitHub Actions runs focused tests and publishes a post-push or PR release report.
6. Report exact files, commit SHA, direct-main or PR route, and CI/deployment as *pending*. End immediately, without monitoring.

## Primary local workspace and operating model
- On the owner's Windows machine, use the existing `flash-ui-portfolio-program` checkout under the Vercel Projects directory as the primary workspace. Confirm the actual root with `git rev-parse --show-toplevel` and check `git status --short --branch` before editing.
- Reuse this checkout for subsequent assignments. Use ordinary feature branches within it when release risk requires a PR. Do not create new clones, worktrees, or batch-specific root folders without explicit owner authorization.
- If the primary checkout is unavailable, dirty, or a required branch is checked out elsewhere, inspect `git worktree list` and report the conflict. Preserve existing commits, unrelated tracked edits, untracked source assets, and stashes. Never force-switch, reset, clean, overwrite, or remove a worktree to resolve the conflict. Obtain explicit approval before moving or deleting any existing worktree.
- After an authorized merge, fetch origin/main and synchronize the primary checkout only when safe; use fast-forward-only synchronization. If local changes or branch ownership block synchronization, preserve them and report the precise remaining action. Do not treat local checkout friction as a failed remote release.
- Keep temporary browser logs, intermediate screenshots, downloads, and helper artifacts out of release commits. Retain only intentional acceptance evidence; stage exact task-owned paths.
- Keep the existing Fast Beta Release OS, GitHub repository, main production branch, and Vercel Git deployment. No parallel release pipeline, release-plumbing project, or new infrastructure unless a demonstrated blocker requires an authorized change.
- Routine changes use independent CI by default. For substantial visual redesigns or complex interactive workflows, use narrowly scoped rendered and functional acceptance when explicitly requested. Test changed behavior, fix actual defects, and retain representative evidence. Do not repeat already-passing checks unless subsequent changes affect them; no exhaustive browsing, redundant gates, CI polling, or deployment waiting.
- Deliver the requested product outcome, not a partial implementation disguised as completion. State unresolved acceptance criteria and genuine blockers. Stop at the existing risk-routed release handoff.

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
