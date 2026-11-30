import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeCatalog} from '../assets/js/catalog-core.mjs';
import {themeSuggestionsForProject,examplesFor} from '../assets/js/theme-gallery-core.mjs';
import {offlineSuggestions,composePrompt,optimizePrompt,exportBrief} from '../assets/js/copilot-core.mjs';
import {integrationAdvice,recommendReuse,reusePlan} from '../assets/js/asset-intelligence-core.mjs';

const read=name=>JSON.parse(fs.readFileSync(new URL(`../data/${name}.json`,import.meta.url),'utf8'));
const master=read('transferable-design-themes'),showcase=read('asset-showcase');
const rows=normalizeCatalog({routes:read('asset-route-resolution'),showcase,previews:read('asset-previews'),themes:master,groups:read('asset-groups'),contracts:read('variant-route-contracts')});
const ideas=read('ideas-discovery-index').ideas;
const generator=read('site-generator-public').entries;
const integrations=read('site-generator-integrations').integrations;
const graph=read('asset-graph.public');
const packages=read('asset-packages');
const exampleSpecs=[
 {id:'ai-driven-market-opportunity-scanner',brief:{productType:'AI market opportunity scanner dashboard',audience:'founders and investors',purpose:'research and compare market opportunities',interaction:'filters and data summaries'}},
 {id:'business-credit-builder-dashboard',idea:true,brief:{productType:'business credit readiness dashboard',audience:'entrepreneurs',purpose:'track credit progress and next steps',interaction:'progress tracking'}},
 {id:'commission-estimator',brief:{productType:'commission calculator',audience:'funding partners',purpose:'estimate commissions',interaction:'inputs and result summary'}},
 {id:'ai-directory-marketplace-site',idea:true,brief:{productType:'directory marketplace',audience:'buyers and sellers',purpose:'search and compare listings',interaction:'search and filters'}},
 {id:'affiliate-id-generator-tool',brief:{productType:'affiliate ID generator',audience:'partner teams',purpose:'create referral identifiers',interaction:'guided form and copy'}}
];

test('five existing catalog examples produce explainable theme, prompt, integration, reuse, and handoff suggestions',()=>{
 for(const spec of exampleSpecs){
  const asset=rows.find(row=>row.id===spec.id);const idea=ideas.find(row=>row.id===spec.id);const promptEntry=generator.find(row=>row.id===spec.id);
  assert.ok(asset||idea||promptEntry,`existing catalog record: ${spec.id}`);
  const record=asset||{id:idea?.id||promptEntry.id,title:idea?.title||promptEntry.name,path:idea?.detail_url||null,catalog:{productType:promptEntry?.type||null,audiences:[promptEntry?.factory?.brief?.audience].filter(Boolean)}};
  const query={...spec.brief,idea:record.title,purpose:[spec.brief.purpose,record.description||''].join(' ')};
  const themeOptions=themeSuggestionsForProject(asset,query,master.themes,3);assert.ok(themeOptions.length,`theme suggestion for ${spec.id}`);assert.ok(themeOptions[0].reasons.length);assert.match(themeOptions[0].evidence,/inferred|Explicit Catalog v2/);assert.ok(themeOptions.length>1,`alternative themes for ${spec.id}`);
  const authored=idea?JSON.parse(fs.readFileSync(new URL(`../${idea.prompt_url.replace(/^\//,'')}`,import.meta.url),'utf8')).prompt:promptEntry?.prompt||`Project: ${record.title}\nSource route: ${record.path||'catalog idea'}`;
  const optimized=optimizePrompt(authored,{brief:{...query,themeId:themeOptions[0].theme.id},theme:themeOptions[0].theme,replaceStyle:true});assert.ok(optimized.trim().length>authored.trim().length);
  const brief={idea:record.title,projectName:record.title,audience:spec.brief.audience,problem:spec.brief.purpose,cta:'Review a clear next step',features:spec.brief.interaction,designDirection:themeOptions[0].theme.concept,themeId:themeOptions[0].theme.id};
  const suggestions=offlineSuggestions({brief,ideas:promptEntry?[promptEntry]:[],themes:master.themes,catalog:showcase,graph,packages,integrations});
  assert.ok(suggestions.integrations.length,`integration or local-only guidance for ${spec.id}`);
  assert.ok(suggestions.integrations.every(item=>item.status));
  assert.ok(suggestions.assets.length,`existing asset reuse opportunity for ${spec.id}`);
  const buildPrompt=composePrompt({brief,suggestions});assert.match(buildPrompt,/Build/);assert.match(buildPrompt,/Reuse candidates:/);
  const handoff=exportBrief({...brief,ideaId:spec.id},optimized);assert.equal(handoff.source,'offline-rule-based');assert.equal(handoff.prompt,optimized);assert.equal(handoff.brief.ideaId,spec.id);assert.ok(handoff.brief.themeId);
  const reuse=asset?recommendReuse(asset,rows,2):[];if(asset)assert.ok(reuse.length,`related recorded assets for ${spec.id}`);
  if(asset)assert.ok(integrationAdvice(asset,integrations).every(item=>/suggestion|unverified/.test(item.status)));
  assert.ok(buildPrompt.length>250,`complete copyable build prompt for ${spec.id}`);
 }
 const estimator=rows.find(row=>row.id==='commission-estimator');assert.equal(estimator.catalog.variantCount,4);
 assert.equal(rows.find(row=>row.id==='affiliate-id-generator-tool').catalog.variantCount,3);
 assert.equal(reusePlan(estimator,rows,packages).options.some(option=>option.action==='create-variant'),true);
 assert.ok(examplesFor('lime-precision-fintech',rows).some(row=>row.id==='commission-estimator'));
});
