import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assetBuildUrl} from '../assets/js/product-factory-core.mjs';

const page=fs.readFileSync(new URL('../imports/index.html',import.meta.url),'utf8');
const json=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file,import.meta.url),'utf8'));

test('Source Library exposes local dry-run/apply/bulk instructions and honest hosted-page limits',()=>{
 for(const text of ['--source','--apply','--bulk','Copy PowerShell command','cannot write to your computer or repository'])assert.ok(page.includes(text),`missing ${text}`);
 assert.equal(/<form[^>]+upload|type=["']file["']|fetch\([^)]*\/api\/upload/i.test(page),false);
});

test('Source Library derives registered projects and historical counts from canonical source records',()=>{
 const approved=json('batch-19c-approved-imports.json'),catalog=json('batch-19c-source-catalog.json'),packages=json('asset-packages.json');
 assert.ok(page.includes('batch-19c-approved-imports.json'));
 assert.ok(page.includes('batch-19c-source-catalog.json'));
 assert.ok(page.includes('asset-packages.json'));
 assert.ok(page.includes('/use-asset/?asset='));
 assert.ok(page.includes('/build/?asset='));
 assert.ok(page.includes('/build/distribute/?asset='));
 assert.ok(approved.entries.length>0);
 assert.ok(catalog.entries.length>0);
 const [route,entry]=Object.entries(packages.entries)[0];
 const handoff=new URL(assetBuildUrl({...entry,previewPath:route},{},'https://example.test'));
 assert.equal(handoff.pathname,'/build/');
 assert.equal(handoff.searchParams.get('asset'),route);
});
