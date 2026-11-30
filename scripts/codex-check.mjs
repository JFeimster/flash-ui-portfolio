#!/usr/bin/env node
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import {changedFiles,classify} from './release-risk.mjs';

const arg=process.argv.find(x=>x.startsWith('--base='));
const base=arg?arg.slice(7):'origin/main';
const files=changedFiles(base);
const risk=classify(files);
const run=(cmd,args,label)=>{
  const r=spawnSync(cmd,args,{stdio:'inherit',shell:false});
  if(r.status!==0) throw new Error(`${label} failed with exit ${r.status}`);
};

run('git',['diff','--check',base],'git diff --check');
const protectedFiles=['data/site-registry.json','data/transferable-design-themes.json'];
const touchedProtected=files.filter(x=>protectedFiles.includes(x));
if(touchedProtected.length&&!process.env.ALLOW_PROTECTED_FILES) throw new Error('Protected files changed without explicit ALLOW_PROTECTED_FILES: '+touchedProtected.join(', '));

for(const f of files.filter(f=>/\.(?:mjs|js)$/.test(f)&&!f.startsWith('sites/')&&fs.existsSync(f))){
  run(process.execPath,['--check',f],`syntax ${f}`);
}

const tests=[];
const add=(...items)=>{for(const t of items)if(fs.existsSync(t)&&!tests.includes(t))tests.push(t)};
if(files.some(f=>/distribution|lead-capture|embed\/calculator/.test(f))) add('tests/distribution.test.mjs');
if(files.some(f=>/^(api\/|assets\/js\/copilot|tests\/copilot)/.test(f))) add('tests/copilot-api.test.mjs','tests/copilot.test.mjs','tests/copilot-provider.test.mjs');
if(files.some(f=>/component-vault|product-factory|use-asset/.test(f))) add('tests/product-factory.test.mjs','tests/asset-product-pipeline.test.mjs');
if(files.some(f=>/collections|business-calculator|extra-financial|tools\//.test(f))) add('tests/collections-and-calculators.test.mjs','tests/product-tools.test.mjs');
if(files.some(f=>/capabilit|mcp-agent|funding-agency/.test(f))) add('tests/capability-factory.test.mjs','tests/capability-factory-ux.test.mjs','tests/capability-ideas.test.mjs');
if(files.some(f=>/tool-factory|factory\//.test(f))) add('tests/tool-factory.test.mjs','tests/tool-factory-2.test.mjs');
if(files.some(f=>/data-discovery|ideas/.test(f))) add('tests/data-discovery.test.mjs','tests/ideas-v2.test.mjs');
if(files.some(f=>/portfolio-nav|navigation/.test(f))) add('tests/portfolio-navigation.test.mjs');
if(files.some(f=>/asset-route-resolution|catalog-core|asset-showcase|asset-groups/.test(f))) add('tests/catalog-v2.test.mjs','tests/eight-file-reconciliation.test.mjs');
if(files.some(f=>/asset-graph|asset-relationships|asset-explorer/.test(f))) add('tests/asset-relationships.test.mjs','tests/asset-explorer.test.mjs');
if(files.some(f=>/asset-intelligence-core|asset-explorer/.test(f))) add('tests/asset-intelligence.test.mjs');
if(files.some(f=>/theme-gallery|site-generator\.js|workbench\.js/.test(f))) add('tests/theme-gallery.test.mjs','tests/copilot.test.mjs','tests/ideas-v2.test.mjs');
if(files.some(f=>/creative-workflows\.test|theme-gallery|copilot-core|asset-intelligence-core/.test(f))) add('tests/creative-workflows.test.mjs');
if(files.some(f=>/import-asset|batch-19c|imports\//.test(f))) add('tests/import-asset.test.mjs','tests/batch-25b-intake.test.mjs','tests/imports-source-library.test.mjs');
if(files.some(f=>/release-risk|codex-check|codex-ship|critical-release/.test(f))) add('tests/fast-release-os.test.mjs');
if(tests.length) run(process.execPath,['--test',...tests],'focused tests');
console.log(JSON.stringify({status:'passed',risk:risk.level,requiresAction:risk.requiresAction,browserSuite:risk.browserSuite,files:files.length,tests},null,2));
