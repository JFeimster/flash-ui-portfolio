# Batch 54 — Product assembly candidate

Baseline: Batch 53 / PR #146, reconciled with current `origin/main` before shipping. This remains a candidate, not a merged release or independent runtime acceptance claim. Existing widget eligibility comes from the current package and component manifests.

## Reusable product configurations

Load a preset from the existing `/build/distribute/` workspace or import its JSON using the existing Import configuration action. Each uses the existing version-1 campaign contract. Save current unsaved changes before loading another preset. Edit branding, CTA and disclosure, then save or attach to the existing build queue.

| Product | Configuration files | Source and design | Eligibility |
| --- | --- | --- | --- |
| Business Funding Cost Analyzer | `funding-cost-distilled.json`, `funding-cost-white-label.json` | `/tools/business-loan-true-cost/`; Lime Precision Fintech recommended, Violet Ledger alternative | Verified reusable loan widget source |
| Funding Broker Earnings Estimator | `broker-earnings-moonshine.json`, `broker-earnings-white-label.json` | Commission Estimator variants 1 and 3; explicit Punk Utility Brutalism / Lime Precision Fintech | Reference/adaptation only until independent runtime and redistribution rights are verified |
| Business Capital Needs Toolkit | `capital-needs-{distilled,white-label}-{runway,working-capital}.json` | `/tools/cash-runway/` and `/tools/working-capital-gap/`; Quiet Intelligence OS recommended, Violet Ledger alternative | Two verified reusable widgets; keep assumptions and outputs distinct |

All files are in `data/distribution-presets/batch-54/`. The selected colors and appearance map to the current widget controls, not to full implementations of the recommended canonical themes. Placeholder white-label branding is editable. CTA labels are drafts; CTA, logo, tracking and lead destinations are deliberately blank. No external data delivery or affiliation is asserted.

## Commission Estimator: dependency and rights gate

The four variant manifests in `data/asset-packages.json` list only each variant's HTML, CSS, script, theme and local assets. Every variant script imports `../shared/config/commission-config.js` and shared calculator, chart and controller modules; these dependencies are not listed in its individual package manifest. Their metadata now marks all four as `partial prototype` with the package-closure limitation. No calculator source was rewritten or original site asset changed. Keep variants 1 and 3 as reference-only adaptation briefs: rights and independent runtime remain unverified. Preserve the shared configuration, engine, pay-plan modules, state, reporting and visual controllers. `shared/config/commission-config.js` marks compensation DEMONSTRATION MODE; `shared/config/partner-links.js` has unconfigured partner destinations. Public export of illustrative assumptions is not blanket redistribution rights for all source assets.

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

The thin adapter calls the existing `distributionPackage`, `createZip` and `validateStoredZip` functions, reads only allowlisted widget modules, and does not call external services. Generated in `C:\Users\jason\Downloads\Flash-UI-Batch54-Products`: 8 campaign JSON files, 6 standalone-tool ZIPs, 6 website-embed ZIPs and 2 reference briefs (22 files total). The exporter validated each stored ZIP against its generated file list. The output is outside the repository and is not committed. Independent browser/runtime acceptance was not performed.

### Practical reuse

- Inside Flash UI: select a preset, edit supported branding and CTA, preview, then save to the existing browser-local workspace or build queue.
- Wix: export Website Embed, paste `embed.html` into the approved HTML Embed element, adjust mobile height/scrolling, and retain the disclosure and fallback link.
- Independent static Vercel deployment: export Standalone Tool, extract the ZIP, verify its manifest and serve the extracted folder independently; `index.html` is the entry point. No live provider credentials are needed. External deployment is outside Batch 54 authorization.
- Capital Needs Toolkit: the four presets produced two runway and two working-capital standalone/website-embed pairs. Use the products as paired configurations, not a new calculation or sum of unlike metrics. No combined launcher is claimed because independent runtime acceptance was not performed. Preserve both disclosures.
- Earnings Estimator: use the existing hosted variant as reference and retain the implementation brief. A source-backed derivative requires dependency closure, actual runtime testing and rights review; a UI reference does not prove distribution eligibility.

## Acceptance status and remaining work

- Per the Fast Beta Release instruction for this task, local test suites and GitHub/Vercel monitoring were not run. The exporter completed and validated generated ZIP contents; standalone runtime, responsive behavior, disclosure rendering, preset-load persistence and browser acceptance remain unverified.
- Commission Estimator variants 1-4 are no longer labeled complete static packages. Variants 1 and 3 remain reference-only; dependency bundling, independent runtime and redistribution-rights review are still required before runnable export.
- The capital toolkit is provided as paired runway and working-capital packages; no combined launcher or combined financial recommendation is claimed.
- Protected registries and source files are preserved. No GitHub issues are closed or modified. Issue #139 remains deferred; no lead delivery, provider operation or imported-source redistribution rights are claimed.
- Release classification, commit, PR URL and candidate SHA are recorded by the Fast Beta ship handoff. CI and Vercel remain pending; this candidate is not merged or production-verified.

## Product reuse

- Open `/build/distribute/`, load/import one of the eight campaign JSON files, edit branding and CTA text, retain the disclosure, preview, then save to the existing browser-local workspace or build queue.
- Wix: use the matching `-website-embed.zip`, place `embed.html` in an approved HTML Embed element, adjust mobile height/scrolling, and keep disclosure and fallback link.
- Independent static hosting: extract a `-standalone-tool.zip` and serve its `index.html`. These generated packages passed stored-ZIP content validation; independently hosted runtime has not been accepted in this batch.
- For Capital Needs, keep runway and working-capital outputs separate and retain each calculator's own assumptions and disclosures.
- For earnings estimation, use the existing hosted variant as a reference and the `.reference.md` adaptation brief; do not distribute its source as a runnable package.
