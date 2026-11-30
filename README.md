# Flash UI Portfolio OS

**Production:** https://flash-ui-portfolio.vercel.app/  
**Repository:** https://github.com/JFeimster/flash-ui-portfolio

A browsable portfolio, source library, product-idea collection and reusable build workspace for AI Studio and Flash UI prototypes. The operating workflow is **discover → inspect → select sources → customize → package → validate**. A live-looking prototype is not evidence of a connected API, production service or deployable application.

## Current release state

Sequence C (#134), Sequence D (#138), Sequence E (#140), the disabled personal Copilot Beta (#141) and the Fast Release OS (#142) are merged. Copilot stays offline-capable with **`COPILOT_AI_ENABLED=false`** in production; it is not a live AI service. See [current task status](TASKS.md), [release evidence](PROJECT_STATUS.md) and the [deferred integration backlog](https://github.com/JFeimster/flash-ui-portfolio/issues/139).

## Where to work

| Task | UI |
| --- | --- |
| Browse static assets and design variants | `/sites/` |
| Inspect connected assets and recorded sources | `/ecosystem/` |
| Explore product collections | `/collections/` |
| Draft AI Studio prompts | `/ideas/`, `/workbench/` |
| Build from existing sources, components and queue | `/build/` |
| Inspect and download eligible static assets | `/use-asset/?asset=<encoded-path>` |
| Generate tool/capability scaffolds | `/factory/`, `/capabilities/` |
| Import and triage sources | `/imports/` |

## Canonical vs additive data

**Do not rewrite or replace** `data/site-registry.json` or `data/transferable-design-themes.json` without an approved migration. Keep original `/sites/` paths. Existing file roles:

- `data/asset-route-resolution.json`: route and source evidence.
- `data/asset-showcase.json`: Catalog v2 product classifications and framework evidence.
- `data/asset-groups.json`, `data/curated-collections.json`: groups and editorial collections.
- `data/asset-previews.json`: preview metadata and actual captured images.
- `data/component-vault.json`: hash-verified source component references.
- `data/asset-packages.json`: eligible portable static packages and blocked/review cases.
- `data/collections-registry.json`, `data/collections/*.json`: product concepts and functional-tool references.
- `data/asset-route-overrides.json`: narrow additive navigation corrections, without changing protected route history.
- `data/maintenance-action-queue.json`: actionable triage generated from the last maintenance run.
- `data/portfolio-os-status.json`: human-readable machine status snapshot; check date and SHA before treating it as current.

## Use existing implementation mechanisms

- New static sites belong in `sites/[slug]/`, with their original source preserved; standalone Next.js/React projects require a separate build and assessment.
- Import with `scripts/import-asset.mjs` in dry-run mode first. Safe apply uses verified source inputs and existing importer protections.
- Product build queue lives in **browser local storage** under `flash-ui-product-build-queue:v1`; export/import the queue JSON for portability. There is no account-sync claim.
- Portable sources use the existing `assets/js/zip-store.mjs` exporter; check the manifest, dependencies, safety constraints and contents. An exported package is not a deployment.
- Asset/route smoke tests and GitHub Actions are the release gate. After asset additions, verify published canonical URLs.

## Operator documents

- [Current execution queue](docs/collection-expansion-execution-queue.md)
- [Maintenance exceptions and priorities](docs/automated-asset-maintenance-report.md)
- [Maintenance runner](scripts/automated-asset-maintenance.mjs)
- [Source route resolution and overlay contract](data/asset-route-resolution.json)
- [Collection count registry](data/collections-registry.json)
- [Collection browser acceptance](scripts/smoke-collections.mjs)
- [Issue reconciliation](docs/portfolio-issue-reconciliation.md)
- [Catalog and importer guide](docs/catalog-and-imports.md)
- [Registry preservation policy](docs/registry-update-workflow.md)

## Release policy

Prefer additive metadata, production-branch deployments, small truthful readiness labels and focused regression tests. Never claim active lender, CRM, payment, AI or MCP integrations without verified provider contracts and runtime configuration. The repository may contain archived exports, partial apps and incomplete dependencies; preserve them for source review rather than forcing static conversion.

## Current maintenance and registry checks

The latest historical maintenance report documents 100 exceptions from 2026-11-26. It is **not a live failure count**. The five malformed external HTTPS paths are corrected in the catalog using a non-destructive overlay; actual URL uptime requires separate validation. The 2026-11-30 consolidation is [PR #136](https://github.com/JFeimster/flash-ui-portfolio/pull/136).

```bash
node scripts/automated-asset-maintenance.mjs --check
node scripts/generate-maintenance-queue.mjs --check
node scripts/sync-collections-registry.mjs --check
node --test tests/eight-file-reconciliation.test.mjs
```

**Runner safety:** The general maintenance command is read-only, works without Windows Downloads paths, and never imports archives. The retired Batch 42 recovery path requires `--apply`, an explicit allowed branch, and all three source input paths. The collection-sync command checks computed counts by default; `--write` only updates cached counts/status in the existing registry.

## Eight existing files covered by the reconciliation

| Existing file | Responsibility |
| --- | --- |
| `docs/collection-expansion-execution-queue.md` | Current queue, completed releases, outstanding issues |
| `docs/automated-asset-maintenance-report.md` | Dated evidence, prioritized exceptions, overlay effect |
| `data/asset-route-resolution.json` | Historical route evidence plus separate effective-navigation contract |
| `scripts/automated-asset-maintenance.mjs` | Safe inspection/verification vs. explicit archived recovery |
| `data/collections-registry.json` | Cached, source-validated collection and working-tool counts |
| `scripts/smoke-collections.mjs` | Browser checks against collection JSON sources |
| `README.md` | Current source and operator instructions |
| `docs/catalog-and-imports.md` | Accurate current migration/import guidance, historic details separated |

No canonical `data/site-registry.json`, theme-master or original `/sites/` changes are necessary.

## Sequence E publication and capability limits

Sequence E uses the existing Component Vault, Distribution Workspace and ZIP validation path. Three portfolio-authored calculator widgets are independently packageable from `/build/`; their package manifests include local module hashes, setup instructions and clear limits. The twelve imported vault records remain source-reference-only because their redistribution rights and standalone runtime have not been independently established.

The Distribution Workspace has a versioned, browser-local consent fixture for testing form behavior. It validates consent, email and attribution identifiers, rejects duplicates, and explicitly reports that no network delivery, CRM, conversion or attribution integration is connected. A real destination remains an external configuration and authorization requirement.

PR #141 published the personal Creation Copilot controls and offline fallback. Its mocked provider/Redis tests do not verify real OpenAI or Upstash behavior. Issue #139 remains deferred; do not infer live AI from the user interface.


## Fast Release OS

Codex uses local risk classification and focused tests, then automates branch push, PR creation and squash merge through `scripts/codex-ship.ps1`. Broad Playwright workflows are manual specialist tools rather than automatic PR gates. Vercel deploys `main`; live production review is intentionally handed to ChatGPT when useful.

- [Fast Release OS](docs/fast-release-os.md)
- `node scripts/release-risk.mjs --json`
- `node scripts/codex-check.mjs`
- `pwsh -NoProfile -File scripts/codex-ship.ps1 -Title "Release title"`

Route-resolution validation remains automatic for route-contract/source changes. Critical release changes use the manual `Critical Release Gate`; ordinary work does not install browsers or wait on production verification.

The focused operator workflow proposal is under review in [PR #144](https://github.com/JFeimster/flash-ui-portfolio/pull/144); it has not been merged or deployed.
