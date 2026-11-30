import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {WIDGETS,normalizeDistribution,destinationUrl,attributionUrl,embedCode,widgetDocument,distributionHandoffUrl,distributionPrefillFromParams,distributionPackage,KIT_TYPES} from '../assets/js/asset-distribution-core.mjs';
import {config} from '../assets/js/business-calculator-config.mjs';
import {readWorkspaceState,writeWorkspaceState} from '../assets/js/portfolio-workspace-core.mjs';
import {createZip,validateStoredZip} from '../assets/js/zip-store.mjs';
import {preparePresetExports} from '../scripts/export-distribution-presets.mjs';
import {createLeadEvent,readLocalLeadEvents,submitLocalLeadEvent} from '../assets/js/lead-capture-core.mjs';
const origin='https://flash-ui-portfolio.vercel.app';
const c={widget:'loan',title:'Partner calculator',brand:'Test brand',cta:'https://example.com/start?keep=1#next',ctaLabel:'Review options',disclosure:'Illustrative estimate. Partner compensation may apply.',partner:'assigned-test-partner',source:'partner site',campaignName:'Launch / trial',leadDestination:'https://example.com/form',asset:WIDGETS.loan.route};
const loadText=path=>fs.readFile(new URL('..'+path,import.meta.url),'utf8').then(x=>x.replace(/\r\n?/g,'\n'));
test('three widgets reuse existing calculator inputs, math, outputs and validation',()=>{
 assert.equal(Object.keys(WIDGETS).length,3);
 for(const key of Object.keys(WIDGETS)){const setup=config[key],data=Object.fromEntries(setup.fields.map(([key,,value])=>[key,value]));const result=setup.calc(data);assert.ok(setup.outputs(result).length>=3);assert.ok(result.assumptions);assert.throws(()=>setup.calc({...data,[setup.fields[0][0]]:-1}));}
 const data=Object.fromEntries(config.loan.fields.map(([key,,value])=>[key,value]));assert.ok(config.loan.calc(data).estimatedApr>12);
});
test('attribution preserves query and fragment, encodes labels and rejects unsafe/private input',()=>{
 const url=new URL(attributionUrl(c.cta,c));assert.equal(url.searchParams.get('keep'),'1');assert.equal(url.hash,'#next');assert.equal(url.searchParams.get('utm_campaign'),'Launch / trial');assert.equal(url.searchParams.get('partner_id'),c.partner);
 for(const value of ['javascript:alert(1)','data:text/html,test','http://example.com','https://user:pass@example.com','https://localhost','https://example.com?email=private','https://example.com#token=secret'])assert.throws(()=>destinationUrl(value));
 assert.throws(()=>attributionUrl(c.cta,{partner:'person@example.com'}));assert.throws(()=>attributionUrl(c.cta,{affiliate:'abc',affiliateParameter:'access_token'}));
});
test('Reuse handoff preselects distribution source and preserves only supported copy fields',async()=>{
 const url=new URL(distributionHandoffUrl({title:'Cash runway',previewPath:'/sites/cash-runway/',description:'Model monthly cash.'},{brand:'North Star',audience:'Small teams',action:'Review scenarios',disclosure:'Illustrative only.'},origin));
 assert.equal(url.pathname,'/build/distribute/');assert.equal(url.searchParams.get('asset'),'/sites/cash-runway/');
 assert.deepEqual(distributionPrefillFromParams(url.searchParams),{title:'Cash runway',brand:'North Star',audience:'Small teams',ctaLabel:'Review scenarios',value:'Model monthly cash.',disclosure:'Illustrative only.'});
 const hostile=new URLSearchParams('brand=ok&leadDestination=https%3A%2F%2Fexample.com&token=secret');assert.deepEqual(distributionPrefillFromParams(hostile),{brand:'ok'});
 const module=await fs.readFile(new URL('../assets/js/distribution-workspace.mjs',import.meta.url),'utf8');assert.match(module,/distributionPrefillFromParams\(params\)/);assert.match(module,/fill\(config\);render\(\)/);
});
test('HTML output escapes user markup and hosted embed includes external fallback',()=>{
 const html=widgetDocument({...c,title:'</title><script>bad()</script>',copy:'</script><script>bad()</script>'});assert.ok(!html.includes('<script>bad()'));assert.match(html,/\\u003c/);
 const embed=embedCode(c,origin);assert.match(embed,/width:100%/);assert.match(embed,/Open calculator in a new tab/);assert.ok(!embed.includes('src="javascript:'));
});
test('every distribution kit validates actual contents and complete normalized hashes',async()=>{
 for(const type of KIT_TYPES){const files=await distributionPackage(c,type,{origin,loadText}),manifest=JSON.parse(files.find(x=>x.name==='package-manifest.json').bytes);for(const record of manifest.files){const bytes=files.find(x=>x.name===record.name).bytes;assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),record.sha256);assert.equal(Buffer.byteLength(bytes),record.size);}assert.equal(manifest.files.length,files.length-1);assert.ok(createZip(files).size>500);await validateStoredZip(createZip(files),files);if(type==='standalone-tool'){assert.ok(files.some(x=>x.name==='index.html'));for(const file of files.filter(x=>x.name.endsWith('.mjs')))for(const [,dep] of file.bytes.matchAll(/from ['"]\.\/([^'"]+)['"]/g))assert.ok(files.some(x=>x.name===dep),dep);}}
});
test('exports enforce disclosure, external capture, actual identifiers and runnable eligibility',async()=>{
 await assert.rejects(()=>distributionPackage({...c,disclosure:''},'website-embed',{origin,loadText}),/disclosure/);
 await assert.rejects(()=>distributionPackage({...c,widget:''},'standalone-tool',{origin,loadText}),/reference-only/);
 await assert.rejects(()=>distributionPackage({...c,leadDestination:''},'lead-magnet',{origin,loadText}),/lead-capture/);
 await assert.rejects(()=>distributionPackage({...c,partner:''},'affiliate-distribution',{origin,loadText}),/identifier/);
});
test('versioned workspace persistence preserves previous curation and configurations',()=>{
 const storage={value:'',getItem(){return this.value},setItem(k,v){this.value=v}};
 const state={favorites:['old'],collections:[{id:'c',name:'Collection',assetIds:['old']}],remixes:[{id:'r',config:{purpose:'keep'}}],distributions:[{id:'d',name:'Partner',config:normalizeDistribution(c)}]};writeWorkspaceState(state,storage);const restored=readWorkspaceState(storage);assert.equal(restored.distributions[0].config.brand,'Test brand');assert.deepEqual(restored.favorites,['old']);assert.equal(restored.remixes[0].config.purpose,'keep');
});

test('ZIP validation rejects changed payload bytes before download',async()=>{const files=[{name:'entry.txt',bytes:'approved'}];await assert.rejects(()=>validateStoredZip(createZip(files),[{name:'entry.txt',bytes:'modified'}]),/do not match/);});

test('browser-local lead capture validates consent, stores no network result and de-duplicates events',()=>{
 const values=new Map(),storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
 assert.throws(()=>createLeadEvent({sourceAssetId:'asset',widgetId:'runway',email:'operator@example.com'}),/Consent/);
 assert.throws(()=>createLeadEvent({sourceAssetId:'asset',widgetId:'runway',email:'invalid',consent:true}),/valid email/);
 assert.throws(()=>normalizeDistribution({...c,captureMode:'local-demo',disclosure:''}),/disclosure/);
 assert.throws(()=>normalizeDistribution({...c,captureMode:'local-demo',disclosureVersion:'invalid version'}),/version/);
 const event=createLeadEvent({sourceAssetId:'asset',widgetId:'runway',email:'operator@example.com',name:'Operator',consent:true,campaign:'fall'},{id:'lead-1',now:'2026-11-30T00:00:00.000Z'});
 const accepted=submitLocalLeadEvent(event,storage);assert.equal(accepted.status,'local-demo-recorded-not-delivered');assert.equal(readLocalLeadEvents(storage).length,1);
 const duplicate=submitLocalLeadEvent(event,storage);assert.equal(duplicate.status,'local-demo-duplicate');assert.equal(readLocalLeadEvents(storage).length,1);
 assert.throws(()=>submitLocalLeadEvent({...event,destinationIntegrationId:'unconfigured'},storage),/no verified delivery adapter/);
});


test('Batch 54 product presets are real editable campaign configurations with no external destination',async()=>{
 const directory=new URL('../data/distribution-presets/batch-54/',import.meta.url);
 const names=(await fs.readdir(directory)).filter(x=>x.endsWith('.json')).sort();
 assert.equal(names.length,8);
 const page=await fs.readFile(new URL('../build/distribute/index.html',import.meta.url),'utf8');
 for(const name of names){
  const raw=JSON.parse(await fs.readFile(new URL(name,directory),'utf8'));
  assert.equal(raw.version,1);const c=normalizeDistribution(raw);
  assert.ok(c.title&&c.disclosure&&c.brief);
  assert.equal(c.captureMode,'not-connected');
  for(const key of ['cta','leadDestination','logo','partner','affiliate'])assert.equal(c[key],'',name+': '+key);
  assert.ok(page.includes('data-product-preset="'+name.slice(0,-5)+'"'),name);
  if(c.widget)assert.equal(c.asset,WIDGETS[c.widget].route,name);
  else{
   assert.match(c.asset,/^\/sites\/commission-estimator\/variant-[13]\/$/);
   assert.match(c.disclosure,/Illustrative/);
   await assert.rejects(()=>distributionPackage(c,'standalone-tool',{origin,loadText}),/reference-only/);
  }
 }
 const module=await fs.readFile(new URL('../assets/js/distribution-workspace.mjs',import.meta.url),'utf8');
 assert.match(module,/restore\(preset\);activeId=''/);
});
test('Batch 54 local export adapter reuses verified ZIP generation for six widgets and retains two non-runnable references',async()=>{
 const files=await preparePresetExports();
 assert.equal(files.filter(f=>f.name.endsWith('.campaign.json')).length,8);
 assert.equal(files.filter(f=>f.name.endsWith('-website-embed.zip')).length,6);
 assert.equal(files.filter(f=>f.name.endsWith('-standalone-tool.zip')).length,6);
 assert.equal(files.filter(f=>f.name.endsWith('.reference.md')).length,2);
 assert.equal(new Set(files.map(f=>f.name)).size,files.length);
 for(const f of files.filter(f=>f.name.endsWith('.zip'))){
  assert.ok(!f.name.startsWith('broker-earnings'));
  assert.equal(f.bytes.readUInt32LE(0),0x04034b50);
 }
});
