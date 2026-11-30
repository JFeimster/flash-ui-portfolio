# Fast Release OS

## Purpose

Keep Codex focused on implementation. Routine release plumbing is deterministic; expensive browser/live-site review moves out of the Codex loop.

## Default path

```text
Codex implementation
  ↓
release-risk.mjs
  ↓
codex-check.mjs
  ↓
codex-ship.ps1
  ↓
feature branch → PR → squash merge
  ↓
main → existing Vercel Git deployment
  ↓
ChatGPT production review only when useful
```

### Not run by default

- Playwright or Chromium installation
- broad site/browser regression
- repeated Vercel polling
- opening every live asset
- long repository audits
- overlapping GitHub Actions suites

### Local verification

`scripts/codex-check.mjs` selects syntax and Node tests from changed paths. Documentation-only work generally gets `git diff --check`; distribution, component, collections, capability, factory, data, navigation, catalog, and relationship code get their focused test sets.

### GitHub Actions

Only critical changes automatically need the manual `Critical Release Gate`. Critical areas include deployment configuration, protected registries, route generation/resolution, import safety, ZIP core, lead capture/security boundaries, and workflow infrastructure.

Broad specialist workflows remain available through `workflow_dispatch` for debugging or major releases. Route-resolution validation stays automatic because generated production route evidence must remain deterministic.

### Standard ship command

```powershell
pwsh -NoProfile -File scripts/codex-ship.ps1 -Title "Sequence X: concise release title"
```

If focused validation fails, Codex fixes the underlying error and reruns. The ship script waits for required PR checks; if they fail or are missing, it stops without bypassing branch protection. Critical Release Gate runs once for critical changes after the workflow is available on default `main`. Diagnose failures before any further remote action.

## Production

`vercel.json` already deploys `main` and blocks other branches. The ship script intentionally does not wait on Vercel. After verifying the exact merged PR and remote merge SHA, it refreshes `origin/main` and synchronizes local `main` only when safe. A different worktree, dirty checkout or fast-forward failure is reported separately from confirmed publication. Feature branch cleanup is not forced during merge.

After Codex returns the PR URL and merge SHA, ask ChatGPT to verify GitHub main, Vercel production SHA, only the affected live routes, and the next task.

## Safety

Fast does not mean bypassing real risk. The workflow preserves feature branches, PR audit history, protected-source checks, focused tests, critical escalation, and truthful integration status while removing repetitive QA that does not need model reasoning.
