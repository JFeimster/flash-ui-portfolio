# GitHub issue reconciliation — Portfolio OS

This is a **source-backed assessment of live GitHub issue status as inspected 2026-11-30**, not automatic issue closure. Historical issue numbers overlap later collection batch labels; check each issue's exact acceptance criteria.

| Issue | Original deliverable | Current evidence | Remaining gap / disposition |
|---|---|---|---|
| [#97](https://github.com/JFeimster/flash-ui-portfolio/issues/97) | Ordered build queue, saved collections, export/import | `/build/`, `product-factory-core.mjs` implement local queue ordering, statuses and portable JSON | **Closed** on GitHub; core queue and import regression exists. Keep any uncovered cross-browser gap as follow-up, not as a reason to reopen automatically |
| [#98](https://github.com/JFeimster/flash-ui-portfolio/issues/98) | Design System and Variant Mixer | `/themes/`, `/compare/` and existing canonical design-theme data | **Closed** on GitHub; transfer remains specification/source-backed, not proof of exported working mixed variants |
| [#99](https://github.com/JFeimster/flash-ui-portfolio/issues/99) | Revenue and Distribution Toolkit | `/build/`, `/use-asset/` have brief/iframe export and configuration infrastructure | **Open** on GitHub. PR #136 added channel-specific distribution handoff and affiliate-disclosure gating; verified live attribution/CRM endpoints and real conversions remain out of scope |
| [#100](https://github.com/JFeimster/flash-ui-portfolio/issues/100) | Reusable Component Vault | `data/component-vault.json`, `/build/`, hash-tested source references | **Open** on GitHub. Vault exists and hashes are checked, but representative independent import/dependency and licensing verification remain required |
| [#101](https://github.com/JFeimster/flash-ui-portfolio/issues/101) | One-Click Build Packages | `assets/js/zip-store.mjs`, `data/asset-packages.json`, `/use-asset/`, `/build/` | **Closed** on GitHub. PR #136 added source SHA-256 manifest and ZIP browser acceptance; no implication of external deployment |

| [#92](https://github.com/JFeimster/flash-ui-portfolio/issues/92) | Registry Intake | Existing importer and protected registry contracts | **Open.** Intake remains additive and guarded; no new intake source was authorized by Sequence E. |
| [#93](https://github.com/JFeimster/flash-ui-portfolio/issues/93) | Asset-to-Product Pipeline | `/build/`, build queue, package contracts and focused regression | **Open.** Existing pipeline remains functional; issue acceptance requires its own end-to-end product decisions. |
| [#95](https://github.com/JFeimster/flash-ui-portfolio/issues/95) | Plugin/MCP/Agent Factory | `/capabilities/` and existing deterministic factory tests | **Open.** No provider connection or paid capability was activated. |
| [#96](https://github.com/JFeimster/flash-ui-portfolio/issues/96) | Project Intelligence & Reuse | Existing discovery, family, compare and reuse routes | **Open.** Sequence E did not redefine its independent acceptance scope. |

Sequence E adds three verified-reusable, portfolio-owned calculator widget records to issue #100's vault evidence. Their source hashes, local dependencies, standalone runtime and ZIP manifests are tested. Imported records remain restricted. Issue #99 remains open: the consent fixture is browser-local and no approved production lead endpoint or attribution destination is connected.

**No issue should be closed solely because its historical batch number appears in another merged PR.** Document exact verification before changing external issue state.

**Issue counts:** For issues #97–#101, three are closed (#97, #98, #101) and two remain open (#99, #100). The separately listed issues #92, #93, #95 and #96 also remain open. Reconcile this file against live GitHub state on future releases.
