import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {applyRouteOverrides} from '../assets/js/catalog-core.mjs';
const root=new URL('../',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(new URL(p,root),'utf8'));
test('all eight original files are revised and their references exist',()=>{
 const locations=[
 'docs/collection-expansion-execution-queue.md','docs/automated-asset-maintenance-report.md',
 'data/asset-route-resolution.json','scripts/automated-asset-maintenance.mjs',
 'data/collections-registry.json','scripts/smoke-collections.mjs','README.md','docs/catalog-and-imports.md'
 ];
 for(const p of locations)assert.ok(fs.existsSync(new URL(p,root)),p);
 const r=fs.readFileSync(new URL('README.md',root),'utf8');
 for(const p of locations)assert.ok(r.includes(p),p+' must be covered in the operator runbook');
});
test('collection counts are computed from individual JSON records, without mutation',()=>{
 const registry=read('data/collections-registry.json');let total=0,working=0;
 for(const group of registry.collections){const json=read(group.dataPath.slice(1));assert.equal(group.count,json.entries.length);assert.equal(group.workingCount||0,json.entries.filter(x=>x.status==='functional-prototype').length);total+=group.count;working+=group.workingCount||0;}
 assert.equal(registry.totalConcepts,total);assert.ok(working>=17);
 const run=spawnSync(process.execPath,['scripts/sync-collections-registry.mjs','--json'],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);
 const info=JSON.parse(run.stdout);assert.equal(info.ideas,total);assert.equal(info.workingTools,working);
});
test('read-only maintenance CLI validates historical evidence and exact external links',()=>{
 const before=fs.statSync(new URL('data/asset-route-resolution.json',root)).mtimeMs;
 const run=spawnSync(process.execPath,['scripts/automated-asset-maintenance.mjs','--check','--json'],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);
 const info=JSON.parse(run.stdout);
 assert.equal(info.mode,'read-only');
 assert.equal(info.historicalExceptions,100);
 assert.equal(info.externalNavigationOverrides,5);
 assert.equal(fs.statSync(new URL('data/asset-route-resolution.json',root)).mtimeMs,before);
 const apply=spawnSync(process.execPath,['scripts/automated-asset-maintenance.mjs','--apply'],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
 assert.notEqual(apply.status,0,'old mutating runner must reject missing pinned inputs');
 assert.match(apply.stderr,/explicit --approved-branch/);
});
test('source route resolution keeps original statuses and lists effect of additive overlay separately',()=>{
 const data=read('data/asset-route-resolution.json'),overrides=read('data/asset-route-overrides.json');
 const prior=JSON.stringify(data.entries);
 const result=applyRouteOverrides(data.entries,overrides);
 assert.equal(JSON.stringify(data.entries),prior);
 assert.equal(result.filter(x=>x.resolutionStatus==='resolved').length,data.summary.resolved+5);
 assert.deepEqual(data.additiveNavigationOverlay.effectiveCatalogNavigation,{resolved:data.summary.resolved+5,unresolved:data.summary.unresolved-5,missingEntrypoint:data.summary.missingEntrypoint});
 assert.equal(data.additiveNavigationOverlay.verification.startsWith('syntax-only'),true);
});
test('historical maintenance report and catalog importer guide acknowledge verified current state',()=>{
 const report=fs.readFileSync(new URL('docs/automated-asset-maintenance-report.md',root),'utf8');
 const guide=fs.readFileSync(new URL('docs/catalog-and-imports.md',root),'utf8');
 const issues=fs.readFileSync(new URL('docs/portfolio-issue-reconciliation.md',root),'utf8');
 assert.match(report,/100 evidence-linked observations/);
 assert.match(report,/2026-11-26/);
 assert.match(guide,/four source-backed variants/);
 assert.ok(!guide.includes('present only as uncommitted files'));
 assert.match(issues,/3 closed/);assert.match(issues,/2 open/);
});
