import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rankAsset, filterAssets, normalizeWorkspaceState, createRemixBrief, briefMarkdown, readWorkspaceState, writeWorkspaceState } from '../assets/js/portfolio-workspace-core.mjs';

const rows = [
  { id:'funding-ui', title:'Funding Route Matcher', path:'/sites/funding-route-matcher/', purpose:'Match borrowers to capital financing options.', catalog:{ productType:'Funding Tool', architecture:['Next.js'], capabilities:['Eligibility questionnaire'], designThemeIds:['neo-brutalist'], audiences:['small business owners'], tags:['capital'] } },
  { id:'editorial', title:'Editorial Journal', path:'/sites/editorial/', purpose:'Publish essays.', catalog:{ productType:'Editorial', architecture:['Static HTML'], capabilities:['search'] } },
  { id:'needs-review', title:'Archived Loan App', catalog:{ productType:'Funding Tool', architecture:['React'] } }
];
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('workspace routes share the portfolio shell and load only local functionality',()=>{
  for(const [route,page] of [['project','project'],['compare','compare'],['remix','remix']]){
    const html=fs.readFileSync(path.join(root,route,'index.html'),'utf8');
    assert.match(html,new RegExp(`data-workspace="${page}"`));
    assert.match(html,/portfolio-nav\.mjs/);
    assert.match(html,/portfolio-workspace\.mjs/);
  }
  const runtime=fs.readFileSync(path.join(root,'assets/js/portfolio-workspace.mjs'),'utf8');
  assert.doesNotMatch(runtime,/https?:\/\/api\.|openai\.com\/v1|fetch\([^)]*https?:/i);
});

test('weighted search expands deterministic aliases and favors exact project names',()=>{
  assert.ok(rankAsset(rows[0],'funding') > rankAsset(rows[1],'funding'));
  assert.deepEqual(filterAssets(rows,'fintech').map(row=>row.id),['funding-ui']);
});

test('combined framework, preview and type filters narrow results',()=>{
  assert.deepEqual(filterAssets(rows,'funding',{framework:'Next.js',preview:'available',type:'Funding Tool'}).map(row=>row.id),['funding-ui']);
  assert.deepEqual(filterAssets(rows,'funding',{preview:'missing'}).map(row=>row.id),['needs-review']);
});

test('remix brief is structured, source-grounded and editable as Markdown',()=>{
  const brief=createRemixBrief({primary:rows[0],secondary:rows[1],purpose:'Funding options for creators',audience:'Independent creators',theme:'Neo Brutalism',framework:'Next.js',functionality:'Compare routes\nExport a summary',integrations:'CRM (planning only)'});
  assert.equal(brief.productObjective,'Funding options for creators');
  assert.equal(brief.sources.primary,'Funding Route Matcher (/sites/funding-route-matcher/)');
  assert.deepEqual(brief.functionalRequirements,['Compare routes','Export a summary']);
  assert.match(briefMarkdown(brief),/^# Implementation Brief/);
  assert.ok(brief.implementationConstraints.some(value=>value.includes('unimplemented integrations')));
});

test('workspace persistence is versioned, deduplicated, bounded and corruption tolerant',()=>{
  const storage={value:'',getItem(){return this.value;},setItem(_key,value){this.value=value;}};
  const value=writeWorkspaceState({collections:[{id:'c1',name:'Ideas',assetIds:['a','a','b']}],comparisons:[{id:'cmp',name:'Two',assetIds:['a','b','a','c','d','e'],preferredId:'b'}],remixes:[{id:'r1',name:'New product',config:{purpose:'x'}}]},storage);
  assert.deepEqual(value.collections[0].assetIds,['a','b']);
  assert.deepEqual(value.comparisons[0].assetIds,['a','b','c','d']);
  assert.equal(readWorkspaceState(storage).comparisons[0].preferredId,'b');
  storage.value='{broken';
  assert.deepEqual(readWorkspaceState(storage).collections,[]);
});
