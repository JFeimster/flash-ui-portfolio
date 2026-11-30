import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applyRouteOverrides,normalizeCatalog} from '../assets/js/catalog-core.mjs';
import {distributionBrief,staticSourceManifest} from '../assets/js/asset-distribution-core.mjs';
import {validatePackageFiles} from '../assets/js/product-factory-core.mjs';
const read=path=>JSON.parse(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8'));
test('maintenance triage preserves evidence and exact source exception categories',()=>{
 const source=read('data/automated-asset-maintenance-report.json');
 const queue=read('data/maintenance-action-queue.json');
 const counts=queue.items.reduce((a,x)=>(a[x.group]=(a[x.group]||0)+1,a),{});
 assert.equal(queue.schema,'flash-ui-maintenance-triage/v1');
 assert.equal(queue.count,source.unresolvedExceptionCount);
 assert.deepEqual(counts,{preview:queue.summary.preview,route:queue.summary.routes,archive:queue.summary.archives,framework:queue.summary.frameworks});
 assert.equal(queue.items.filter(x=>x.status==='override-candidate').length,5);
 assert.equal(queue.items.filter(x=>x.priority==='P0').length,1);
});
test('external URL correction overlays are exact, non-mutating and source-backed',()=>{
 const original=read('data/asset-route-resolution.json');
 const overlay=read('data/asset-route-overrides.json');
 const before=JSON.stringify(original);
 const entries=applyRouteOverrides(original.entries,overlay);
 assert.equal(JSON.stringify(original),before);
 assert.equal(overlay.entries.length,5);
 for(const rule of overlay.entries){
  const found=entries.find(x=>x.slug===rule.slug);
  assert.equal(found.resolvedPath,rule.destination);
  assert.equal(found.productionVerification,'unverified');
  assert.equal(found.resolutionStatus,'resolved');
 }
 const nonmatching=applyRouteOverrides([{slug:'bizcred-ai',originalPath:'/https://OTHER.example/',resolutionStatus:'unresolved',resolvedPath:''}],overlay);
 assert.equal(nonmatching[0].resolvedPath,'');
 const row=normalizeCatalog({routes:{entries:original.entries,groups:[]},routeOverrides:overlay}).find(x=>x.id==='bizcred-ai');
 assert.equal(row.path,'https://bizcred-ai.vercel.app/');
});
test('distribution handoff is grounded and affiliate use requires a real disclosure',()=>{
 const e={title:'Sample',previewPath:'/sites/sample/',sourcePath:'sites/sample/index.html',externalDependencies:[]};
 const document=distributionBrief(e,{channel:'wix-embed',action:'Check eligibility',brand:'Pilot'},'https://flash-ui-portfolio.vercel.app');
 assert.match(document,/iframe/);assert.match(document,/Tracking: NOT CONNECTED/);
 assert.match(document,/Pilot/);
 assert.throws(()=>distributionBrief(e,{channel:'affiliate-tool'},'https://flash-ui-portfolio.vercel.app'),/approved.*disclosure/i);
 const affiliate=distributionBrief(e,{channel:'affiliate-tool',disclosure:'Partner referral compensation may apply.'});
 assert.match(affiliate,/Partner referral compensation/);
 assert.throws(()=>distributionBrief(e,{channel:'not-real'}),/Unsupported/);
});
test('portable package manifest captures original content hashes without claiming deployment',async()=>{
 const e={title:'Sample',previewPath:'/sites/sample/',sourcePath:'sites/sample/index.html',externalDependencies:[]};
 const bytes=new TextEncoder().encode('<h1>Sample</h1>');
 const files=[{name:'index.html',source:'/sites/sample/index.html',bytes}];
 const manifest=await staticSourceManifest(e,files);
 assert.equal(manifest.files[0].size,bytes.byteLength);
 assert.match(manifest.files[0].sha256,/^[0-9a-f]{64}$/);
 assert.equal(manifest.readiness,'source-backed-not-deployed');
 const addition=[...files,{name:'CUSTOMIZE.md',bytes:'Instructions'},{name:'README.md',bytes:'Not deployed'},{name:'DISTRIBUTION.md',bytes:distributionBrief(e)},{name:'package-manifest.json',bytes:JSON.stringify(manifest)}];
 assert.equal(validatePackageFiles(addition),true);
 await assert.rejects(()=>staticSourceManifest(e,[files[0],files[0]]),/Unsafe or duplicate/);
});
test('existing asset exporter incorporates package manifest and distribution controls',()=>{
 const html=fs.readFileSync(new URL('../assets/js/use-asset.mjs',import.meta.url),'utf8');
 for(const needle of ['id="distributionChannel"','id="briefDisclosure"','DISTRIBUTION.md','package-manifest.json','staticSourceManifest','validatePackageFiles'])assert.ok(html.includes(needle),needle);
});
test('operating queue and README describe the current architecture',()=>{
 const readText=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.match(readText('README.md'),/Portfolio OS/);
 assert.match(readText('docs/collection-expansion-execution-queue.md'),/PR #131/);
 assert.match(readText('docs/portfolio-issue-reconciliation.md'),/Issue|issue/);
});
