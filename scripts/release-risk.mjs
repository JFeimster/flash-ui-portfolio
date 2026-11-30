#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export function changedFiles(base='origin/main'){
  const run=(args)=>execFileSync('git',args,{encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
  return [...new Set([...run(['diff','--name-only',base]),...run(['ls-files','--others','--exclude-standard'])])].sort();
}

const matches=(file,patterns)=>patterns.some(p=>p instanceof RegExp?p.test(file):file===p||file.startsWith(p));

export function classify(files){
  const critical=[
    'vercel.json','data/site-registry.json','data/transferable-design-themes.json',
    'scripts/import-asset.mjs','scripts/generate-route-resolution.ps1','assets/js/zip-store.mjs',
    'assets/js/lead-capture-core.mjs','data/asset-route-resolution.json','.github/workflows/',
    'api/','assets/js/copilot-api-core.mjs','assets/js/copilot-provider.mjs',
    'assets/js/portfolio-nav.mjs','assets/css/portfolio-nav.css','assets/js/app.js',
    'scripts/codex-check.mjs','scripts/release-risk.mjs',
    'assets/js/copilot-core.mjs','scripts/codex-ship.ps1'
  ];
  const high=[
    'assets/js/asset-distribution-core.mjs','assets/js/distribution-widget.mjs','assets/js/distribution-workspace.mjs',
    'assets/js/business-calculators-core.mjs','assets/js/extra-financial-calculators-core.mjs',
    'assets/js/component-vault-core.mjs','scripts/build-component-vault.mjs','data/component-vault.json',
    'assets/js/product-factory-core.mjs','assets/js/use-asset.mjs','assets/js/copilot.mjs',
    'data/asset-packages.json','sites/'
  ];
  let level='low';
  if(files.some(f=>matches(f,critical))) level='critical';
  else if(files.some(f=>matches(f,high))) level='high';
  else if(files.some(f=>/^(assets\/|build\/|factory\/|capabilities\/|collections\/|tools\/|generator\/|workbench\/|ecosystem\/|imports\/|maintenance\/|embed\/|ideas\/)/.test(f))) level='normal';
  let browserSuite='none';
  if(files.some(f=>/^(assets\/js\/distribution-|assets\/js\/lead-capture-core\.mjs|embed\/calculator\/|build\/distribute\/)/.test(f))) browserSuite='distribution';
  else if(files.some(f=>/^(factory\/|assets\/js\/tool-factory|assets\/js\/zip-store\.mjs)/.test(f))) browserSuite='factory';
  else if(files.some(f=>/^(assets\/js\/portfolio-nav\.mjs|assets\/js\/use-asset\.mjs|generator\/|sites\/index\.html|index\.html)/.test(f))) browserSuite='portfolio';
  return {level,requiresAction:level==='critical',browserSuite,files};
}

const here=path.resolve(fileURLToPath(import.meta.url));
if(process.argv[1]&&path.resolve(process.argv[1])===here){
  const arg=process.argv.find(x=>x.startsWith('--base='));
  const base=arg?arg.slice(7):'origin/main';
  const result=classify(changedFiles(base));
  if(process.argv.includes('--json')) console.log(JSON.stringify(result,null,2));
  else console.log(`Release risk: ${result.level}; GitHub gate: ${result.requiresAction?'required':'not required'}; browser: ${result.browserSuite}; files: ${result.files.length}`);
}
