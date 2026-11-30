#!/usr/bin/env node
// Deterministic, safe, read-only by default. Never retries archive imports or changes source assets.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const report=JSON.parse(fs.readFileSync(path.join(root,'data/automated-asset-maintenance-report.json'),'utf8'));
const source='data/automated-asset-maintenance-report.json';
const slug=x=>x.slug||x.title||x.archive||x.id;
const items=[
 ...report.preview.failures.map(x=>({id:'preview:'+x.id,group:'preview',priority:'P0',label:x.id,evidence:x,action:'Inspect rendered entrypoint and preview capture diagnostics; retry only when source is verified',status:'needs-source-review'})),
 ...report.routeResolution.unresolvedEntries.map(x=>{const external=/^\/https:\/\//.test(x.originalPath);return{id:'route:'+slug(x),group:'route',priority:external?'P1':'P2',label:x.title,evidence:x,action:external?'Map explicit HTTPS destination via additive override; verify navigation separately from uptime':'Locate verified entrypoint or redirect evidence; do not fabricate files',status:external?'override-candidate':'needs-source-review'}}),
 ...report.deferredArchives.map(x=>({id:'archive:'+slug(x),group:'archive',priority:'P2',label:x.slug,evidence:x,action:/Missing relative|missing|Hub or static/i.test(x.reason)?'Recover original missing dependency or preserve as incomplete':'Retain importer safeguards; inspect archive policy failure before any extraction',status:'deferred'})),
 ...report.framework.unresolved.map((x,i)=>({id:'framework:'+i+':'+slug(x),group:'framework',priority:'P3',label:x.archive,evidence:x,action:'Associate only using unique source/archive metadata or repository evidence; otherwise defer',status:'unmatched'}))
];
const queue={schema:'flash-ui-maintenance-triage/v1',source,sourceGeneratedAt:report.generatedAt,sourceCount:report.unresolvedExceptionCount,count:items.length,summary:{preview:report.preview.failures.length,routes:report.routeResolution.unresolvedEntries.length,archives:report.deferredArchives.length,frameworks:report.framework.unresolved.length},notes:['Priority classification is a review plan, not a successful repair','External URL overrides address discoverability only; link uptime remains unverified','Do not relax ZIP traversal, decompression, file-count, or size protections'],items};
if(items.length!==report.unresolvedExceptionCount)throw Error('Source exception count mismatch');
const target=path.join(root,'data/maintenance-action-queue.json');
if(process.argv.includes('--write')){fs.writeFileSync(target,JSON.stringify(queue,null,2)+'\n');console.log('Wrote '+items.length+' evidence-backed actions');}
else{const current=JSON.parse(fs.readFileSync(target,'utf8'));if(JSON.stringify(current)!==JSON.stringify(queue))throw Error('Maintenance queue stale; use --write to regenerate');console.log('Maintenance queue verified: '+items.length+' items');}
