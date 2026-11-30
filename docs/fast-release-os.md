# Flash UI Portfolio OS — Fast Beta Release

## Goal
Maximize Codex implementation time while avoiding expensive waiting and browser sessions. The repository already has working scripts and GitHub workflows; this adapts those rather than duplicating them.

| Classification | Examples | Shipping |
| --- | --- | --- |
| low / normal | docs, tests, isolated static UI/theme files, additive metadata | Non-force push directly to `main`, then exit |
| high / critical | standalone sites/source ZIPs, shared infrastructure, authentication, payments, lead capture, runtime config, catalogs, workflow/release rules, unfamiliar files | PR, then exit; owner/ChatGPT reviews and merges |
| protected canonical | `data/site-registry.json`, `data/transferable-design-themes.json` | Blocked from routine beta shipping; explicit approval required |

**Intentional beta tradeoff:** direct-main code can deploy before GitHub Actions completes. No automated rollback is claimed.

## Operating commands

From a synchronized local branch (origin/main must be its ancestor):

```powershell
pwsh -NoProfile -File scripts/codex-ship.ps1 -Title "Improve isolated idea cards" -Paths @("ideas/index.html","assets/css/ideas.css")
```

Default skips local test execution. To opt in when the user expressly requests it, append `-RunLocalTests`.

The script inspects both committed changes relative to origin/main and explicitly staged task files; it refuses unrelated pre-staged files, directories, unsafe paths, and protected registries. No automatic `git add -A` across the repository. A low/normal branch pushes its HEAD to `main` only if GitHub accepts a fast-forward. A high/critical candidate opens or reuses a PR; **it does not run the manual Critical Release Gate, merge, poll CI or wait for Vercel**.

If already on local `main`, it must first equal current origin/main. For high-risk changes it creates a feature branch before committing.

### Release evidence

The lightweight GitHub Actions **Beta release evidence** job runs on `main` pushes and PRs. It:
- classifies the changed paths and records candidate SHA/CI trigger,
- runs existing focused deterministic validation through `scripts/codex-check.mjs`, not Chromium,
- publishes a GitHub Actions summary and artifact `flash-ui-beta-release-report` with JSON result, changed-file and route hints, and next-action guidance,
- never asserts that Vercel or a live asset has been browser-verified.

For high-risk UI changes, a reviewer may separately run the existing `Critical Release Gate` or browser workflow if warranted. This is **not** part of the Codex release session.

### ChatGPT handoff

For direct-main: "Review latest Flash UI deployment and GitHub Actions report; inspect only the changed routes and recommend next steps."

For high-risk PR: "Review Flash UI PR #N; inspect focused CI and source safeguards, merge if green, then verify relevant Vercel deployment."

The attached screenshot shows local Batch 53 changes on a feature branch. **Unpushed local changes cannot be inspected or merged by the GitHub connector.** Preserve local work, fetch GitHub `main`, and reconcile that branch before the new shipping script is used. Do not discard or overwrite uncommitted work.

### Existing repo constraints
Preserve `data/site-registry.json`, `data/transferable-design-themes.json`, original `sites/` paths and existing Vercel `main` deployment settings. Do not introduce a new app framework, additional branch ruleset, another build queue, or a second deployment pipeline.
