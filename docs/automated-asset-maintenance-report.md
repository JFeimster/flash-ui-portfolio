# Automated Asset Maintenance — Batches 43–47

> **Historical evidence (generated 2026-11-26).** Figures below describe the recorded Batch 43–47 run. PR #136 was merged on 2026-11-30 with a non-mutating, additive navigation override for five malformed HTTPS paths. That overlay does not rewrite the original resolution data or prove external websites are currently up. Do not count these entries as repaired in the historic totals.

## Operator actions (current triage)

The normalized work queue is [`data/maintenance-action-queue.json`](../data/maintenance-action-queue.json), browsable at [`/maintenance/`](https://flash-ui-portfolio.vercel.app/maintenance/). The queue retains **100 evidence-linked observations**: 1 preview, 17 routes, 12 deferred archives, 70 ambiguous framework associations. Priority denotes suggested operator order; no automatic fix is implied.

| Priority | Scope | Required evidence before marking resolved |
| --- | --- | --- |
| P0 | Creator House visual fidelity preview (1) | Inspect actual HTML entrypoint, capture output and response; rerun local render and record success |
| P1 | Five malformed `/https://...` original route entries | Catalog navigation uses `data/asset-route-overrides.json`; check destination URL availability separately |
| P2 | Other 12 historic route exceptions plus 12 deferred archives | Find an existing canonical entrypoint or source dependency; keep archive traversal/size restrictions |
| P3 | 70 ambiguous framework associations | Exact repository/archive/project identity with metadata hashes, never inferred from a similar name |

**Effective navigation is different from recorded source resolution.** The historic file records 297 resolved and 15 unresolved entries, plus 2 missing entrypoints. Applying five exact external-link overlays in the catalog produces **302 navigation-resolvable entries and 10 still-unresolved entries**; the 2 missing entrypoints and all archived exceptions remain. These effective figures represent catalog navigation, **not verified production routes**, and do not overwrite the historic summary.

## Repeatable, safe validation

```bash
node scripts/automated-asset-maintenance.mjs --check
node scripts/generate-maintenance-queue.mjs --check
node scripts/sync-collections-registry.mjs --check
```

The historical multi-phase archive recovery and preview pipeline is deliberately a separate, explicit `--apply` operation with pinned input manifests and a named approved branch. It must not be triggered by a normal report/health check. Prior production smoke 280/280 was performed before later catalog changes and is not an independent post-release verification.

---

- Recovered blocked archives: 17
- Cataloged framework implementations: 13/83
- Project families with grouped implementations: 2
- Framework implementations grouped: 9
- Previews generated: 171
- Unresolved exceptions: 100
- Production smoke: 280/280 passed; 0 failed
- Local routes: passed
- Tests: passed

## Deferred archives

- funding-data-room-copilot-neo-brutalist-site (neo-brutalist-site.zip): Hub or static index.html is missing
- gpt-action-architect-theme-4-feimster-operator-lab (gpt-action-architect-theme-4-feimster-operator-lab.zip): Missing relative dependencies: ../../styles.css (escapes project); ../../script.js (escapes project)
- hard-money-variant-4-static (static.zip): Archive remains blocked by traversal, file-count, size, or compression-ratio protections.
- moonshine-capital-partners-neo-brutalist-static (static.zip): Archive remains blocked by traversal, file-count, size, or compression-ratio protections.
- moonshine-capital-partners-version-1-static (static.zip): Archive remains blocked by traversal, file-count, size, or compression-ratio protections.
- moonshine-capital-partners-version-2-static (static.zip): Archive remains blocked by traversal, file-count, size, or compression-ratio protections.
- moonshine-capital-partners-version-3-static (static.zip): Archive remains blocked by traversal, file-count, size, or compression-ratio protections.
- ai-agent-arsenal-flash-ui-3 (flash-ui-3.zip): Archive remains blocked by traversal, file-count, size, or compression-ratio protections.
- partner-profile-engine-slug-static-1 (static-1.zip): Archive remains blocked by traversal, file-count, size, or compression-ratio protections.
- studio-ai (Studio-AI.zip): Missing relative dependencies: contact.html
- bizcredit-os-1 (bizcredit-os-1.zip): Archive remains blocked by traversal, file-count, size, or compression-ratio protections.
- cashflow-copilot-5 (cashflow-copilot-5.zip): Archive remains blocked by traversal, file-count, size, or compression-ratio protections.

## Unresolved framework associations and metadata scans

- adultcreators-ai-starter.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- ai-business-credit-builder-source.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- distilled-funding-web-scaffold.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- funding-portal-bots-starter.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- seo-repair-agent-mvp.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Text2Videio v0.0.3.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- veterans-distilled-build-2026-11-04-v2.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- distilled-funding-industries-next-production.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- distilled-funding-industries-production.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- JSON.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- distilled-funding-tools-batch3.zip: Matched group has no existing resolved route or showcase record.
- Jester.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- JSON.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- 49e72347-6961-4e59-a73f-e0f2f6adf77d.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- a6e9cf7b-096b-4d3d-b54f-5322b11a2680.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- moonshine-site-factory-example.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- moonshine-site-factory-v2.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- moonshine-site-factory-v3.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- moonshine-site-factory-v4-static.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Business-Loan-Affiliate-Hub.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- distilled-ai.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- distilled-learn.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- distilled-solutions-source-clean.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- distilled-tools-nextjs.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- moonshine-capital-repo.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- veterans-distilled-build-2026-11-04.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Astroship+v2.2.0.zip: Matched group has no existing resolved route or showcase record.
- Nextly — Landing Page Template for startups.zip: Matched group has no existing resolved route or showcase record.
- stablo-free-v3.0.0.zip: Matched group has no existing resolved route or showcase record.
- acquistack-ai.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- agency-lab.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- alan-watts-archive.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Alan-Watts-Directory.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- alan-watts-wisdom.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Am I Fundable Clean.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- distilled-solutions.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- dmv-bizfund-os-ui-test.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- dmv-bizfund-os.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Flash UI.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- flash-ui-jester-portfolio-variations.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- flash-ui-jester-sync.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- flash-ui-jester-variants.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- flash-ui-portfolio-codex.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- flash-ui-portfolio-gentleman-variants.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- flash-ui-portfolio-use-asset.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Flash-UI-Portfolio.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- funding-operator-os-homepage-v2.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- gpt-file-arsenal-nextjs.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- moonshine-broker.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- moonshine-capital-portal-main.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- newsletter-builder.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Seller-Transition-Exchange-v3.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Vercel Projects.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- cash-command-center.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- dmv-bizfund-os-main.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Hard-Money-Lenders-main.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- nextjs.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- flash-ui-nextjs-3.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- nextjs-1.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- svelte-1.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- wix-1.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- ai-funding-pathfinder.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- elitebroker-ai.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- funding-partners-os---agent-dashboard.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Gemini Appsmith.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- Finance-Gap-Calculator-main.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- bizcredit-os.zip: Matched group has no existing resolved route or showcase record.
- Flowise-main.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- funding-pathfinder.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.
- venture-build-ai.zip: No unique existing project or family match from archive name, identifiers, package metadata, or catalog evidence.

## Unresolved route-resolution entries

- missing-entrypoint: _archive-review — /sites/_archive-review/ (The source path exists locally but has no index.html entrypoint.)
- unresolved: AI Funding Strategist Landing Page 1 — /sites/AI Funding Strategist Landing Page 1/ (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: Embed Widget Studio 2 — /sites/Embed Widget Studio 2/ (No verified local entrypoint or canonical destination evidence was found.)
- missing-entrypoint: 1. Fash UI Templates (Notion) — /sites/1. Fash UI Templates (Notion)/ (The source path exists locally but has no index.html entrypoint.)
- unresolved: sites Editorial Bento Grid Marketing Site 3 index.html — /sites/Editorial Bento Grid Marketing Site 3 index.html (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: sites Editorial Bento Grid Marketing Site 2 index.html — /sites/Editorial Bento Grid Marketing Site 2 index.html (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: Stockout Death Spiral Estimator 1 — /sites/Stockout Death Spiral Estimator 1/ (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: sites Editorial Bento Grid Marketing Site 1 index.html — /sites/Editorial Bento Grid Marketing Site 1 index.html (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: sites Niche_Factory_2 index.html — /sites/Niche_Factory_2 index.html (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: sites Business Loan Affiliate Pillar 1 index.html — /sites/Business Loan Affiliate Pillar 1 index.html (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: sites Business Loan Affiliate Pillar 2 index.html — /sites/Business Loan Affiliate Pillar 2 index.html (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: sites Niche_Factory_1 index.html — /sites/Niche_Factory_1 index.html (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: BizCredit Builder AI — /https://bizcred-ai.vercel.app/ (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: BizCredit Builder GPT — /https://bizcred-omega.vercel.app/ (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: BizCredit Builder Prototype — /https://biz-credit-builder.vercel.app/ (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: BizCredit OS — /https://bizcredit-os.vercel.app/ (No verified local entrypoint or canonical destination evidence was found.)
- unresolved: BizFin OS — /https://bizfin-os.vercel.app/ (No verified local entrypoint or canonical destination evidence was found.)

## Preview capture failures

- creator-house-visual-fidelity-site — /sites/creator-house-visual-fidelity-site/: Empty page or missing-page response

## Sequence E follow-up (2026-11-30)

The historic report remains immutable evidence. Sequence E retained all importer limits and left the 12 deferred archives and 70 ambiguous framework associations deferred because no exact source identity evidence was added. The five BizCredit/BizFin override destinations were probed as external HTTPS pages during release preparation; reachability is only an availability observation and does not prove ownership, application functionality or deployment identity. Creator House remains an existing source-backed route pending an isolated current preview-capture result; no replacement image or placeholder route was introduced.
