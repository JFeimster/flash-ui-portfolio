# Flash UI Portfolio OS — Current Execution Queue

Updated: 2026-11-30. This is the current operator queue, not authorization for ongoing autonomous external changes.

## Source-of-truth rules
- Canonical legacy index: `data/site-registry.json` (do not rewrite without explicit approval).
- Existing theme master: `data/transferable-design-themes.json` (preserve).
- Product catalog: additive `data/asset-showcase.json` and route evidence; do not introduce a second asset catalog.
- Product concepts: `data/collections-registry.json` plus collection-specific JSON.
- Reuse: `/build/`, `/use-asset/`, `data/component-vault.json`, `data/asset-packages.json`.
- Operator status: `data/portfolio-os-status.json`; triage: `data/maintenance-action-queue.json`.
- Recorded smoke reports are dated evidence, not guaranteed live-service verification.

## Completed and verified from merged source
- PR #115: Plugin/MCP/Agent Capability Factory.
- PR #116: 25 MCP/Agent product concepts.
- PR #118: 20 funding-agency and automation concepts.
- PR #121: Shared collections registry and three business calculators.
- PR #122: 20 collections, 178 concepts and 17 browser-based functional utilities.
- PRs #124–#127: Commission Estimator, Catalog v2 and Portfolio OS workspaces.
- PR #128: Creation Copilot adapter (reported secure; live availability depends on configuration).
- PRs #129–#130: Asset recovery and canonical smoke repair.
- PR #131: Asset maintenance; 17 recovered archives, 171 previews, 100 documented exceptions.

## Completed consolidation — PR #136 (merged, production READY)

Merged commit `0df70461cf01c453bef1ea8588f618d8d43c25c3` on 2026-11-30. Work included safe external-link navigation overrides, source-hashed static ZIP manifests, distribution/disclosure handoffs, a searchable 100-item maintenance triage, queue import deduplication and passed browser CI. None of the historic 100 source exceptions was silently erased. Check current deployment separately from this dated record.

## Eight-file reconciliation — this release

1. `docs/collection-expansion-execution-queue.md` — current release history and concrete remaining tasks.
2. `docs/automated-asset-maintenance-report.md` — dated evidence, priority triage and verified repair status.
3. `data/asset-route-resolution.json` — baseline-preserving overlay contract, effective navigation totals and verification limits.
4. `scripts/automated-asset-maintenance.mjs` — safe default read-only check and explicit legacy apply mode.
5. `data/collections-registry.json` — documented source-derived counts and deterministic verification command.
6. `scripts/smoke-collections.mjs` — check actual source counts/paths and working-state behavior rather than hardcoded totals.
7. `README.md` — current operator runbook and command map.
8. `docs/catalog-and-imports.md` — current import/catalog contracts; move stale 2026-11 base-revision claims to history.

### Following execution targets

- Resolve the Creator House preview failure with a source-backed entrypoint and successful capture (P0), not a made-up redirect.
- Validate all five external target URLs independently; the catalog correction establishes correct syntax, not live uptime.
- Recover the remaining 12 broken route/entrypoint cases only where original local or repository sources exist; preserve archive restrictions.
- Audit 12 deferred archives and 70 ambiguous framework associations; do not force a match based on name similarity.
- Finish GitHub issues #99 (distribution end-to-end attribution/consent) and #100 (component import/dependency proof); #97, #98, and #101 are already closed.
- Replace static release snapshots only after a verified production smoke and new evidence; keep historic baselines dated.

## Historical consolidation checklist (completed; retained for audit)
1. **Evidence and operator source of truth.** Refresh README/this queue and record machine-readable release and maintenance status. Reconcile historical issue IDs to actual PR evidence.
2. **Safe routing and exception triage.** Produce prioritized exception queue; apply high-confidence external URL syntax corrections as additive overrides. Preserve deferred or ambiguous source records.
3. **Build/Reuse UX.** Reuse existing local build queue, component vault, static package manifest and ZIP store. Improve eligibility, package manifest, customization brief and copy/export handoff.
4. **Distribution.** Generate reviewable CTA, embed and disclosure handoffs from verified static asset inputs; do not claim working attribution or approved financial referrals.
5. **Verification.** Unit tests, existing navigation/site browser smoke, route protection and deployed alias SHA verification.

## Not-complete / evidence required (after PR #136)
- 12 deferred archives: retain safeguards and locate missing original assets when possible.
- 70 ambiguous framework associations: no forced project matches.
- 17 legacy route exceptions: five have explicit external destination syntax; other entries require source/redirect evidence.
- One failed creator-house preview requires render diagnosis.
- Search volume and SEO keyword values remain hypotheses until evidence is gathered.
- Provider-specific lender, CRM, messaging, payments, API and MCP actions require real contracts, scopes and test fixtures.

## Historical release record
Earlier batch numbering collides with independent GitHub issues #97–101. Those issues concern Build Queues, Design/Variant Mixer, Revenue/Distribution, Component Vault and One-Click Packages. Do not close them merely because a different release used the same number. See `docs/portfolio-issue-reconciliation.md`.

## Execution principles
No redundant parallel backends. Preserve original URLs, static site assets, registries and verified theme identifiers. Release features as user-facing working flows; distinguish design specifications, browser-only simulations, source-backed exports and verified live integrations. Resolve test failures on the release branch before merging.

## Local validation commands

```bash
node scripts/automated-asset-maintenance.mjs --check
node scripts/generate-maintenance-queue.mjs --check
node scripts/sync-collections-registry.mjs --check
node --test tests/eight-file-reconciliation.test.mjs
```

`--check` does not apply archive imports, overwrite registries or capture paid assets. Only source-backed counts may be refreshed with `node scripts/sync-collections-registry.mjs --write` on an explicitly authorized working branch.

## Sequence E release candidate

Base: `3d88f67bf0b57a9830c0ed401d1a4cbc672b69e6` (PR #138). The release candidate adds verified Component Vault export records for the three portfolio-owned calculator widgets, a package manifest and local standalone verification path, plus consent-aware browser-local capture behavior in the existing Distribution Workspace. It does not connect a CRM, webhook, affiliate platform or customer lead destination.

Maintenance evidence remains additive: the historical report is preserved, deferred archives retain their import protections, and ambiguous framework records remain unmatched pending direct identity evidence. Production smoke and final deployment verification are required after the release PR merges.
