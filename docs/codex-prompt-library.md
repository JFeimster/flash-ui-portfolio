# Codex Prompt Library — Fast Release OS

The repository-level `AGENTS.md` is the default operating contract. Prompts should describe what to build, not repeat release plumbing.

## Default implementation prompt

```txt
Repository:
JFeimster/flash-ui-portfolio

Task:
[DESCRIBE THE USER-FACING OUTCOME]

Constraints:
- Reuse existing architecture and source-of-truth files.
- Preserve protected registries, original assets, and public routes unless explicitly authorized.
- Implement working functionality, not a parallel system.
- Run the repository Fast Release OS.
- Infer and repair focused validation failures without stopping for routine approval.
- Commit, push, open one PR, squash merge when eligible, and hand production review to ChatGPT.
- Do not run broad browser/live-site QA unless scripts/release-risk.mjs classifies it as required.

Return only:
- implemented outcome
- PR URL and merge SHA
- focused checks
- risk class / critical gate result
- real blockers
```

## Continue / fix prompt

```txt
Continue the current Flash UI task from the existing branch.
Read the exact failing output, fix the smallest underlying cause, rerun only the focused failing check, and continue through scripts/codex-ship.ps1.
Do not restart the audit, rerun broad browser suites, or ask for routine confirmation.
Stop only for a genuine external credential/authorization blocker, destructive migration, protected-file authorization, or unresolved product decision.
```

## Force a critical release gate

```powershell
gh workflow run critical-release.yml --ref <branch> -f suite=none
```

Use `suite=distribution`, `suite=factory`, or `suite=portfolio` only when browser behavior materially changed.

## Post-release ChatGPT handoff

```txt
Review the latest Flash UI release. Verify main SHA, Vercel production deployment, affected routes, and only the live assets materially changed by the release. Identify release-blocking defects and recommend the next task.
```

## Manual specialist workflows

Broad workflows remain available through `workflow_dispatch` for debugging or major releases, not automatic PR gates. Route-resolution validation remains automatic for route/source-contract changes because it protects generated production routing evidence.
