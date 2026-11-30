import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createZip} from '../assets/js/zip-store.mjs';
import {addBuildQueueItem,assetBuildUrl,BUILD_QUEUE_KEY,BUILD_STATUSES,componentBytes,createBuildConfiguration,generateImplementationPrompt,loadBuildQueue,normalizeBuildQueue,normalizeWorkbenchHandoff,packageEligibility,recommendIntegrations,safeArchivePath,saveBuildQueue,validatePackageFiles} from '../assets/js/product-factory-core.mjs';
import {componentPackage,reusableComponent} from '../assets/js/component-vault-core.mjs';

const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const vault=JSON.parse(read('data/component-vault.json'));

test('component vault contains source-backed records with current verified hashes',()=>{
 assert.ok(vault.records.length>=15);
 assert.ok(vault.records.every(item=>(item.sourcePath.startsWith('sites/')||item.sourcePath.startsWith('assets/'))&&(item.sourceUrl.startsWith('/sites/')||item.sourceUrl.startsWith('/assets/'))&&item.sourceHash.length===64));
 for(const item of vault.records){const bytes=fs.readFileSync(new URL('../'+item.sourcePath,import.meta.url)),normalized=Buffer.from(bytes.toString('utf8').replace(/\r\n?/g,'\n'),'utf8');assert.equal(crypto.createHash('sha256').update(normalized).digest('hex'),item.sourceHash);if(item.readiness==='verified-reusable'){assert.equal(reusableComponent(item),true);assert.match(item.license,/Portfolio-authored/);assert.equal(item.independentlyRunnable,true)}else{assert.match(item.license,/review source project terms/);assert.equal(reusableComponent(item),false)}}
});

test('verified calculator components export complete source-backed standalone packages',async()=>{
 const record=vault.records.find(item=>item.id==='flash-ui-portfolio:runway-calculator-widget');assert.ok(record);
 const load=async source=>fs.readFileSync(new URL('..'+source,import.meta.url),'utf8').replace(/\r\n?/g,'\n');
 const files=await componentPackage(record,load,{validateFiles:validatePackageFiles});
 assert.ok(files.some(file=>file.name==='index.html'));assert.ok(files.some(file=>file.name==='lead-capture-core.mjs'));assert.ok(files.some(file=>file.name==='component-manifest.json'));
 const manifest=JSON.parse(files.find(file=>file.name==='component-manifest.json').bytes);assert.equal(manifest.entryPoint,'index.html');assert.equal(manifest.component.readiness,'verified-reusable');assert.equal(manifest.files.length,record.packageFiles.length+1);
 await assert.rejects(()=>componentPackage(vault.records.find(item=>item.readiness==='source-reference-only'),load,{validateFiles:validatePackageFiles}),/source-reference-only/);
});

test('offline integration recommendations match actual requested requirements',()=>{
 const results=recommendIntegrations('Collect lead form entries and persist customer records');
 assert.ok(results.some(x=>x.id==='forms'));
 assert.ok(results.some(x=>x.id==='database'));
 assert.equal(recommendIntegrations('A static visual quote page').length,0);
});

test('implementation prompts preserve source references, limitations and integration setup',()=>{
 const item=createBuildConfiguration({name:'Funding route tool',purpose:'Help owners compare funding routes',audience:'Small business owners',framework:'Next.js',theme:{id:'neo-brutalist'},functionalSource:{title:'Funding reference',url:'/sites/funding/'},visualSource:{title:'Jester design',url:'/sites/jester/'},components:[{id:'form',name:'Lead form',readiness:'source-reference-only',sourceUrl:'/sites/form.html'}],integrations:[{id:'forms',required:true}],integrationReferences:[{name:'Tally',reason:'form overlap',status:'Catalog metadata only; not connected.'}]});
 assert.equal(item.specification.implementationStatus,'specification-only');assert.equal(item.specification.integrations[0].required,true);
 assert.match(item.prompt,/Funding reference/);assert.match(item.prompt,/Jester design/);assert.match(item.prompt,/Next\.js/);assert.match(item.prompt,/Catalog metadata only; not connected/);assert.match(item.prompt,/not put credentials in client code/);
 assert.deepEqual(BUILD_STATUSES,['Idea','Specified','Ready to build','Building','Testing','Ready to deploy','Deployed']);
});

test('asset and Workbench handoffs preserve reviewed context with bounded payloads',()=>{
 const url=new URL(assetBuildUrl({title:'Runway Planner',previewPath:'/sites/runway/'},{brand:'North Star',audience:'Independent operators',action:'Compare monthly cash scenarios'},'https://example.test'));
 assert.equal(url.pathname,'/build/');assert.equal(url.searchParams.get('asset'),'/sites/runway/');assert.equal(url.searchParams.get('productName'),'North Star Runway Planner');assert.equal(url.searchParams.get('audience'),'Independent operators');assert.equal(url.searchParams.get('purpose'),'Compare monthly cash scenarios');
 const handoff=normalizeWorkbenchHandoff({schemaVersion:'flash-ui-workbench-build-handoff/v1',ideaId:'cash-runway',prompt:'Reviewed operator draft',audience:'Small teams'});assert.equal(handoff.ideaId,'cash-runway');assert.equal(handoff.prompt,'Reviewed operator draft');assert.equal(handoff.audience,'Small teams');
 assert.equal(normalizeWorkbenchHandoff({schemaVersion:'other',ideaId:'cash-runway',prompt:'draft'}),null);assert.equal(normalizeWorkbenchHandoff({schemaVersion:'flash-ui-workbench-build-handoff/v1',ideaId:'cash-runway',prompt:'x'.repeat(30001)}),null);
 const workbench=read('assets/js/workbench.js'),factory=read('assets/js/product-factory.mjs'),html=read('workbench/index.html'),reuse=read('assets/js/use-asset.mjs');assert.match(workbench,/flash-ui-workbench-build-handoff:v1/);assert.match(workbench,/openProductFactory/);assert.match(factory,/params\.get\('idea'\)/);assert.match(factory,/handoff\.prompt/);assert.match(html,/Continue in Asset-to-Product/);assert.match(reuse,/assetBuildUrl\(entry,config,location\.origin\)/);assert.match(reuse,/distributionHandoffUrl\(entry,config,location\.origin\)/);
});

test('queue round-trips in replaceable local storage and de-duplicates configs',()=>{
 const values=new Map();const storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
 let queue=loadBuildQueue(storage);const item=createBuildConfiguration({name:'Queue A',purpose:'Plan'} ,{id:'a',now:'2026-11-30T00:00:00Z'});
 queue=addBuildQueueItem(queue,item).queue;assert.equal(saveBuildQueue(queue,storage).items.length,1);assert.equal(loadBuildQueue(storage).items[0].specification.name,'Queue A');
 const equivalent={...item,id:'another-id'};assert.equal(addBuildQueueItem(queue,equivalent).added,false);
 const imported=normalizeBuildQueue({schemaVersion:'flash-ui-build-queue/v1',items:[item,{...item,id:'a'},{id:'b',status:'nonsense',priority:99,specification:{name:'Queue B'}}]});assert.equal(imported.items.length,2);assert.equal(imported.items[1].status,'Idea');assert.equal(imported.items[1].priority,5);
 assert.ok(values.has(BUILD_QUEUE_KEY));assert.throws(()=>normalizeBuildQueue({schemaVersion:'bad',items:[]}),/Unsupported/);
});

test('package eligibility is constrained by verified inputs and ZIP paths are safe',()=>{
 assert.equal(packageEligibility('source-backed-starter',null,[]).eligible,false);
 assert.equal(packageEligibility('source-backed-starter',null,[vault.records.find(item=>item.readiness==='source-reference-only')]).eligible,false);
 assert.equal(packageEligibility('source-backed-starter',null,[vault.records.find(item=>item.readiness==='verified-reusable')]).eligible,true);
 assert.equal(packageEligibility('runnable-static',{status:'partial prototype',files:[]}).eligible,false);
 assert.equal(packageEligibility('runnable-static',{status:'complete static site',files:[{source:'/sites/a/index.html',name:'index.html'}],missingFiles:[]}).eligible,true);
 for(const path of ['/absolute.txt','../escape.js','components/../../escape.js','C:/secret','assets/.env','keys/id_rsa'])assert.equal(safeArchivePath(path),false,path);
 assert.equal(safeArchivePath('components/cards/form-card.html'),true);
 assert.throws(()=>validatePackageFiles([{name:'../escape.js',bytes:'x'}]),/Unsafe/);
 assert.throws(()=>validatePackageFiles([{name:'index.html',bytes:'a'},{name:'index.html',bytes:'b'}]),/Duplicate/);
 assert.throws(()=>validatePackageFiles([{name:'sites/index.html',source:'/private/file',bytes:'x'}]),/Unapproved/);
 assert.equal(validatePackageFiles([{name:'calculator.mjs',source:'/assets/js/distribution-widget.mjs',bytes:'export const component=true;'}]),true);
 assert.throws(()=>validatePackageFiles([{name:'component.mjs',source:'/assets/js/private/secret.mjs',bytes:'x'}]),/Unapproved/);
 assert.throws(()=>validatePackageFiles([{name:'src/config.js',bytes:'const api_key = "live-secret-value-123";'}]),/Credential-like/);
 assert.equal(validatePackageFiles([{name:'src/config.js',bytes:'const apiKey = process.env.API_KEY;'}]),true);
});

test('component hashes and exported text remain stable across Windows and Linux line endings',async()=>{
 const canonical=Buffer.from('first\nsecond\n','utf8'),hash=crypto.createHash('sha256').update(canonical).digest('hex'),record={name:'Cross platform fixture',sourcePath:'sites/fixture.txt',sourceUrl:'/sites/fixture.txt',sourceHash:hash};
 const bytes=await componentBytes(record,async()=>new Response(Buffer.from('first\r\nsecond\r\n','utf8'),{status:200}));assert.equal(Buffer.from(bytes).toString('utf8'),'first\nsecond\n');
});

test('existing ZIP store produces checked package file entries without a competing exporter',async()=>{
 const files=[{name:'index.html',bytes:'<main>Ready</main>'},{name:'product-spec.json',bytes:'{}'},{name:'README.md',bytes:'Not deployed'}];validatePackageFiles(files);const zip=Buffer.from(await createZip(files).arrayBuffer());const names=[];let cursor=0;while(zip.readUInt32LE(cursor)===0x04034b50){const size=zip.readUInt32LE(cursor+18),nameLength=zip.readUInt16LE(cursor+26),extraLength=zip.readUInt16LE(cursor+28);names.push(zip.subarray(cursor+30,cursor+30+nameLength).toString());cursor+=30+nameLength+extraLength+size}assert.deepEqual(names,files.map(x=>x.name));assert.equal(zip.readUInt32LE(cursor),0x02014b50);
});

test('factory extends the established build route and preserves existing copilot/package adapters',()=>{
 const html=read('build/index.html'),module=read('assets/js/product-factory.mjs'),copilot=read('assets/js/copilot.mjs'),zipper=read('assets/js/zip-store.mjs');
 assert.match(html,/id="tab-components"/);assert.match(html,/id="tab-queue"/);assert.match(html,/id="tab-export"/);assert.match(html,/id="existingIdea"/);assert.match(html,/id="savedContext"/);
 assert.match(module,/asset-packages\.json/);assert.match(module,/createZip/);assert.match(module,/package-manifest\.json/);assert.match(module,/componentBytes/);assert.match(module,/flash-ui-portfolio-workspace-v1|readWorkspaceState/);
 assert.match(copilot,/flash-ui-product-factory-copilot:v1/);assert.match(copilot,/overwrite:false/);assert.match(zipper,/export function createZip/);
});
