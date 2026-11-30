# Flash UI Portfolio OS development rules

Read `TASKS.md` and `PROJECT_STATUS.md` before changing a release. Work from the next dependency-ready item and record evidence after each release. Current priority: build operator-facing product workflows that discover, compare, adapt, queue and package existing assets; repository administration is supporting work.

- Preserve `data/site-registry.json` and `data/transferable-design-themes.json` byte-for-byte. Preserve original source assets, live routes, local browser state, and the shared navigation stacking fix.
- Use additive records and existing catalog, asset graph, route contracts, collection, packaging, Generator, and Workbench infrastructure. Do not create a parallel catalog or similarity registry.
- Portfolio-owned interfaces use Voltage Brutalism. Imported sites and theme previews retain their own designs.
- Do not infer working integrations, external market demand, revenue, or deployment readiness from catalog metadata alone. Label rule-based output accurately.
- Keep imports transactional and idempotent. Test apply and rollback in isolated temporary workspaces. Do not overwrite an existing destination or delete a source export.
- Use focused checks, protected-file hash checks, route checks, and production verification. Record the actual revision and observed URLs before marking a release live.
- Keep external connections and provider actions explicitly unconfigured until real contracts and authorization exist. Do not expose secrets. Use existing authenticated Copilot controls when configured; keep deterministic offline paths complete. Do not bill providers during implementation or validation.

Release order: importer contract; Asset Intelligence and Design Studio; AI Creation Copilot; automation and opportunity/commercialization; Sequence C Asset-to-Product Factory. Continue into later operator workflows without restarting completed audits. Independent modules may proceed in parallel after their contracts are established. Avoid simultaneous edits to shared registries, catalog core, renderer, or global styles.
