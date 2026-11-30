# Catalog and asset intake operator guide

## Source contract

`asset-showcase.json.projects[id].catalog` is the optional version 2 product metadata extension. The canonical registry and `transferable-design-themes.json` remain authoritative and unchanged. Do not create a second catalog. `assets/js/catalog-core.mjs` combines route identities, existing grouping and curated collections, showcase copy, previews, route contracts and external references without mutating inputs.

Supported fields: `schemaVersion`, `productCategory`, `productSubcategory`, `productType`, `industries`, `audiences`, `capabilities`, `designThemeIds`, `layoutStyles`, `lifecycle`, `architecture`, `distributionMethods`, `repositoryUrl`, `productionUrl`, `integrations`, `variantCount`, `defaultVariantId`, `tags`, `createdAt`, `updatedAt`, `provenance`, and `variants`. Unknown scalar values are null; unknown collections are empty. An empty integrations array means evidence is unavailable, not verified absence. Integration objects may contain `id`, `name`, `status` (unverified, declared, or verified) and supporting evidence. Never infer verified service connectivity from interface copy.

Category values reuse existing categories. Product types currently introduced are `calculator` and `generator`; explicit future types can be added with source evidence. Other dimensions retain source-authored classifications; no speculative bulk taxonomy is applied. Dates use ISO 8601; missing/invalid dates sort after dated records with title/identity tie breaking.

Precedence: resolved routes own IDs, original implementation fields and destinations; showcase catalog owns product classification; explicit showcase copy owns title/description; existing group/category/audience copy provides legacy fallbacks. Verified resolved group members determine counts. Variant IDs are explicit contract IDs or `group-id--variant-N`; a default must match an actual member. `catalog.variants[variantId]` can carry `designThemeIds` and provenance. Group themes are the union of explicit canonical IDs and verified member themes. Themes match exact IDs or master-defined aliases only. Unrecognized names remain suggestions, never new master definitions. Similar titles are insufficient evidence.

Directory filters keep old `q`, `category`, `type`, `style`, `browse`, `sort`, `saved`, and `view` links. Additional parameters use catalog field names. Advanced dimensions appear under disclosure. Theme filtering can choose an existing matching variant capture without changing the project destination/default. Favorites retain their existing storage key and canonical IDs.

## Migration

```powershell
node scripts/migrate-catalog.mjs
node scripts/migrate-catalog.mjs --apply
node --test tests/catalog-v2.test.mjs
```

The small cohort uses existing showcase evidence and exact source manifest IDs. Review `data/catalog-migration-review.json`. Existing classifications take precedence. **Historical base revision note (superseded):** Commission Estimator was absent when this guide was first drafted. As of 2026-11-30, the repository contains `sites/commission-estimator/` with a hub and four source-backed variants. The route-resolution file confirms `/sites/commission-estimator/` and `/sites/commission-estimator/variant-1/` through `/variant-4/` as resolved paths. Do not rerun the old import as if these assets were missing.

## Architecture audit

`docs/catalog-v2-baseline.json` records revision, SHA-256 checksums, group IDs, all resolved/unresolved route identities, relevant tests and filename consumers before changes. `/sites/` and `/` load `app.js`, which dynamically loads the shared core and existing Voltage renderer. `grouped-directory.js` has no active HTML loader and is left untouched. `grouping-enhancements.js` belongs to the older asset-actions path; it is not the current directory renderer. Asset explorer, variant hub, graph/package builders and reuse pipeline retain their separate existing contracts. The canonical navigation CSS and homepage stacking hotfix remain untouched.

**Historical audit baseline only (not the current CI result):** The original Catalog v2 audit recorded 109 Node tests with 108 passing and an outdated `batch-20-reuse` status-label mismatch. Current verification is determined by the live GitHub Actions workflows and source-backed smoke scripts. Do not carry a historical failure into a current release status without rerunning its test. Browser acceptance covers navigation, catalog search, group/variant links and mobile layouts.

## Validation matrix

Pure normalization/filter tests cover source immutability, deterministic output, membership/default identity, theme union and unknown mappings, metadata search, missing dates, canonical destinations and duplicate suppression. Browser checks cover real favorites, dialogs, URL state and responsive navigation. Importer integration fixtures exercise staging, archive rejection, filesystem collisions, no-overwrite behavior, rollback, stale plans and idempotence. Local structural/reference validation does not establish live integrations or production availability. Production acceptance follows a separately authorized deployment.

## Import commands (Windows PowerShell)

```powershell
node scripts/import-asset.mjs --source="C:\Exports\site.zip" --slug=my-site --dry-run
node scripts/import-asset.mjs --source="C:\Exports\site.zip" --slug=my-site --apply
node scripts/import-static-zip.mjs "C:\Exports\site.zip" --slug=my-site --apply
node scripts/import-asset.mjs --manifest="C:\Exports\external-project.json" --mode=external --dry-run
```

The importer defaults to dry-run. ZIPs are checked for signature, unsafe paths, symlinks, collisions and expansion limits, then extracted to an isolated temporary directory. Static and grouped imports write an additive approved-import record and regenerate route resolution. Existing and external modes add only showcase catalog metadata; external records require an HTTPS production URL. Reports can be saved with `--report=docs/my-import-report.json`. Apply rejects unresolved warnings. Do not run package scripts from imported source.

## Existing Commission Estimator — verified in main (2026-11-30)

The repository already contains the hub, four variants and shared calculator engine. Public routes in `data/asset-route-resolution.json` are `/sites/commission-estimator/` and `/sites/commission-estimator/variant-1/` through `variant-4/`. Keep these original routes and source files. If publishing changes, run the route smoke and relevant calculator tests; do **not** import it a second time.

The earlier `brokers-manifesto` theme alias was an unresolved suggestion when first drafted. Do not silently insert it into `transferable-design-themes.json`; use source-verified canonical IDs or preserve an unresolved mapping in additive metadata.

## Current maintenance and import workflow

```powershell
node scripts/automated-asset-maintenance.mjs --check
node scripts/generate-maintenance-queue.mjs --check
node scripts/sync-collections-registry.mjs --check
node scripts/import-asset.mjs --source "C:\Exports\new-site.zip"
node scripts/import-asset.mjs --source "C:\Exports\new-site.zip" --apply
node scripts/import-asset.mjs --bulk "C:\Exports\incoming"
```

Run the first command as a dry run. Review `sourceKind`, `duplicateStatus`, duplicate and related-file evidence, destination, route, entrypoint, dependency status, blockers and `recommendedNextAction`. An exact fingerprint match is a confirmed duplicate and must reuse its existing route; high file-path/content overlap is only a potential variation and remains additive after operator review. Apply refuses unsafe, conflicting, framework and incomplete sources. A successful static apply regenerates route resolution and `data/asset-packages.json` inside the same rollback boundary. Complete static packages then appear in the existing `/use-asset/`, `/build/` and `/build/distribute/` flows; review-only sources receive no package actions.

The hosted `/imports/` Source Library is a read-only view of published manifests. Its copy buttons provide commands for a local PowerShell session; the page has no file upload or repository write service.

The normal maintenance command is read-only and requires no local Downloads files. Old Batch 42 recovery is a separately gated `--apply` operation with an explicit batch branch and three pinned source manifest inputs, not a general maintenance command.

For catalog navigation, the immutable historic route records live in `data/asset-route-resolution.json`; the five malformed BizCredit/BizFin HTTPS references use `data/asset-route-overrides.json` in the catalog renderer. `additiveNavigationOverlay` describes a derived effective view; it does not change the original 328 route observations. External URL syntax is not a current availability claim.

Collection counts are cached in `data/collections-registry.json` but derived from the referenced source collections. Use `scripts/sync-collections-registry.mjs --check` before release; `--write` is an intentional metadata update, not a content import.

## Source provenance and historical notes

This guide preserves the original Catalog v2 migration design for reference, while the current operational sources are the route resolver, additive showcase metadata, existing importer, existing ZIP/package builder and test suite. Do not create competing catalog or package systems.

### Product readiness boundary

`data/component-vault.json` may include portfolio-authored verified-reusable records alongside imported source references. Only records marked `verified-reusable` and `exportEligible: true` can be exported as component packages. Imported records with unknown redistribution rights stay reference-only even when their source hash is valid. Distribution capture configurations use browser-local test storage unless an approved, server-side destination contract is separately verified.
