# Batch 54 — Product assembly candidate

Baseline: ae9a7ce2d1a5abe0877a56b06edd9590a4bbd7ec (Batch 53 / PR #146). This is a candidate implementation, not a merged release or new runtime acceptance claim. Existing widget eligibility comes from `data/component-vault.json`; new presets require focused execution and release validation.

## Reusable product configurations

Load a preset from the existing `/build/distribute/` workspace or import its JSON using the existing Import configuration action. Each uses the existing version-1 campaign contract. Save current unsaved changes before loading another preset. Edit branding, CTA and disclosure, then save or attach to the existing build queue.

| Product | Configuration files | Source and design | Eligibility |
| --- | --- | --- | --- |
| Business Funding Cost Analyzer | `funding-cost-distilled.json`, `funding-cost-white-label.json` | `/tools/business-loan-true-cost/`; Lime Precision Fintech recommended, Violet Ledger alternative | Verified reusable loan widget source |
| Funding Broker Earnings Estimator | `broker-earnings-moonshine.json`, `broker-earnings-white-label.json` | Commission Estimator variants 1 and 3; explicit Punk Utility Brutalism / Lime Precision Fintech | Reference/adaptation only until independent runtime and redistribution rights are verified |
| Business Capital Needs Toolkit | `capital-needs-{distilled,white-label}-{runway,working-capital}.json` | `/tools/cash-runway/` and `/tools/working-capital-gap/`; Quiet Intelligence OS recommended, Violet Ledger alternative | Two verified reusable widgets; keep assumptions and outputs distinct |

All files are in `data/distribution-presets/batch-54/`. The selected colors and appearance map to the current widget controls, not to full implementations of the recommended canonical themes. Placeholder white-label branding is editable. CTA labels are drafts; CTA, logo, tracking and lead destinations are deliberately blank. No external data delivery or affiliation is asserted.

## Commission Estimator: dependency and rights gate

The four variant manifests in `data/asset-packages.json` list only each variant's HTML, CSS, script, theme and local assets. Every variant script imports `../shared/config/commission-config.js` and `../shared/lib/controller.js` / calculator libraries; these shared dependencies are not listed in the individual variant manifests. A complete-static label alone is therefore insufficient to claim a standalone export. Preserve the shared configuration, engine, pay-plan modules, state, reporting and visual controllers. The source `shared/config/commission-config.js` marks compensation as DEMONSTRATION MODE; `shared/config/partner-links.js` has unconfigured partner destinations. Public export of illustrative assumptions is not blanket redistribution rights for all source assets.

| Variant | Theme evidence |
| --- | --- |
| 1 | `punk-utility-brutalism`, explicit, selected default |
| 2 | `brokers-manifesto`, explicit local identifier; absent from canonical theme master |
| 3 | `lime-precision-fintech`, explicit |
| 4 | `pastel-intelligence`, explicit |

Verify transitive local JS, HTML, CSS and asset dependencies from the exact variant before any runnable derivative. Preserve relative paths and original source. Where rights remain unverified, export only a source-linked adaptation brief and retain the existing hosted reference. Do not replace demonstration rates or infer actual partner compensation.

## Generate existing distribution kits locally

Run from the repository root with Node 22 and a **new output folder outside the repository**:

```powershell
node scripts/export-distribution-presets.mjs --out "C:\Users\jason\Downloads\Flash-UI-Batch54-Products"
```

The thin adapter calls the existing `distributionPackage`, `createZip` and `validateStoredZip` functions, reads only allowlisted widget modules, and does not call external services. Intended output: eight campaign JSON files, twelve ZIPs (standalone and embed for six widget configurations), and two reference briefs. Generated ZIPs are not committed. Run the command and verify outputs before reporting them as delivered.

### Practical reuse

- Inside Flash UI: select a preset, edit supported branding and CTA, preview, then save to the existing browser-local workspace or build queue.
- Wix: export Website Embed, paste `embed.html` into the approved HTML Embed element, adjust mobile height/scrolling, and retain the disclosure and fallback link.
- Independent static Vercel deployment: export Standalone Tool, extract the ZIP, verify its manifest and serve the extracted folder independently; `index.html` is the entry point. No live provider credentials are needed. External deployment is outside Batch 54 authorization.
- Capital Needs Toolkit: use the runway and working-capital presets as a paired configuration, not a new calculation or sum of unlike metrics. A combined product can use two existing standalone widgets on a relative-link or iframe launcher, only after independent package verification. Preserve both disclosures.
- Earnings Estimator: use the existing hosted variant as reference and retain the implementation brief. A source-backed derivative requires dependency closure, actual runtime testing and rights review; a UI reference does not prove distribution eligibility.

## Release acceptance still required

- Execute `node scripts/codex-check.mjs` and the risk classifier from the reconciled feature branch. Run the new mocked PowerShell regression with PowerShell available.
- Generate the kits using the command above; inspect manifests, validate representative exported widget runtime, mobile layout, disclosures, and the deliberate unconfigured CTA state. Confirm presets load without overwriting saved configurations.
- Repair Commission Estimator package eligibility only if the actual dependency closure and rights support it; otherwise retain the reference-only handoff and accurately surface the gap in existing package metadata.
- Verify the paired capital toolkit or retain two validated packages and an assembly brief. Do not duplicate calculation logic.
- Preserve protected registries, all original imported sources, existing routes and saved state. Update existing release evidence after actual checks; Issue #139 remains deferred. Do not claim live lead delivery, provider operation or imported-source redistribution rights.
