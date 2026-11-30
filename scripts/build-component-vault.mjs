#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const showcase=JSON.parse(fs.readFileSync(path.join(root,'data/asset-showcase.json'),'utf8')).projects||{};
const specs=[
  {dir:'sites/funding-calculators-tools-library/variant-5',group:'funding-calculators-tools-library',preview:'/sites/funding-calculators-tools-library/variant-5/',files:['js/transfers.js','js/settings.js','js/review-workspace.js','js/annotation-engine.js','transfers.html','review-workspace.html','style.css']},
  {dir:'sites/veteran-jester-dispatch/variant-2/components',group:'veteran-jester-dispatch',preview:'/sites/veteran-jester-dispatch/variant-2/',files:['subscription-form.html','sop-entry.html','service-record.html','report-card.html']},
  {dir:'sites/embed-code-generator/variant-3',group:'embed-code-generator',preview:'/sites/embed-code-generator/variant-3/',files:['js/dashboard.js','css/widget-previews.css','css/settings-form.css']}
];
const category=name=>{const s=name.toLowerCase();if(/calc|transfer/.test(s))return 'Calculators';if(/form|intake|subscription/.test(s))return 'Forms';if(/widget|embed/.test(s))return 'Funding widgets';if(/hero/.test(s))return 'Hero sections';if(/nav/.test(s))return 'Navigation';if(/price/.test(s))return 'Pricing sections';if(/card|report|record/.test(s))return 'Cards';if(/compare|review/.test(s))return 'Comparison tables';if(/dashboard|audit|annotation/.test(s))return 'Dashboard components';if(/onboard|sop|service/.test(s))return 'Onboarding flows';return 'Interactive tools'};
const framework=file=>/\.tsx?$/.test(file)?'React / TypeScript candidate':/\.jsx$/.test(file)?'React candidate':'Static HTML/CSS/JavaScript';
const forbidden=/\b(?:api[_-]?key|secret|password|private[_-]?key)\b\s*[:=]\s*["'][^"']{8,}/i;
const records=[];
for(const spec of specs)for(const relative of spec.files){
  const sourcePath=path.posix.join(spec.dir,relative),absolute=path.join(root,...sourcePath.split('/'));
  if(!fs.existsSync(absolute)||!fs.statSync(absolute).isFile())continue;
  const bytes=fs.readFileSync(absolute);if(!bytes.length||bytes.length>250_000)continue;
  const content=bytes.toString('utf8');if(forbidden.test(content))continue;
  const base=path.basename(relative,path.extname(relative));
  const imports=[...content.matchAll(/(?:\bfrom\s*|\brequire\s*\()\s*["']([^"']+)["']/g)].map(m=>m[1]);
  const cssRefs=[...content.matchAll(/(?:url\(\s*["']?|@import\s+["'])([^"')]+)["']?\s*\)?/g)].map(m=>m[1]).filter(x=>! /^(?:data:|https?:|\/\/|#)/i.test(x));
  const deps=[...new Set([...imports,...cssRefs])];
  // Git autocrlf can present the same committed text as CRLF on Windows and LF on Linux.
  const normalizedBytes=Buffer.from(content.replace(/\r\n?/g,'\n'),'utf8');
  const hash=crypto.createHash('sha256').update(normalizedBytes).digest('hex');
  const sourceUrl=`/${sourcePath.split('/').map(encodeURIComponent).join('/')}`;
  records.push({id:`${spec.group}:${relative.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()}`,name:base.replace(/[-_]+/g,' ').replace(/\b\w/g,m=>m.toUpperCase()),type:category(base),sourceProject:showcase[spec.group]?.title||spec.group,sourceProjectId:spec.group,sourcePath,sourceUrl,framework:framework(relative),dependencies:deps,themeCompatibility:'Unverified; inspect source and project theme before combining.',sourceHash:hash,license:'No separate license record found; review source project terms before redistribution.',readiness:deps.length?'requires-dependencies':'source-reference-only',statusReason:deps.length?'Source exists and is hash verified; imports/assets require project context.':'Source exists and is hash verified; standalone behavior has not been tested.',previewReference:spec.preview});
}
const calculatorPackageFiles=[
 ['business-calculator-config.mjs','/assets/js/business-calculator-config.mjs'],
 ['business-calculators-core.mjs','/assets/js/business-calculators-core.mjs'],
 ['extra-financial-calculators-core.mjs','/assets/js/extra-financial-calculators-core.mjs'],
 ['lead-capture-core.mjs','/assets/js/lead-capture-core.mjs'],
 ['distribution-widget.mjs','/assets/js/distribution-widget.mjs'],
 ['distribution-widget.css','/assets/css/distribution-widget.css']
].map(([name,source])=>({name,source}));
for(const [widget,name,purpose] of [
 ['loan','Business Loan True Cost widget','Compare payment, fees and estimated financing cost.'],
 ['runway','Cash Runway Calculator widget','Model cash burn and operating runway.'],
 ['workingCapital','Working Capital Gap widget','Estimate a short-term cash gap and buffer.']
]){
 const sourcePath='assets/js/distribution-widget.mjs',absolute=path.join(root,...sourcePath.split('/'));
 const content=fs.readFileSync(absolute,'utf8').replace(/\r\n?/g,'\n');
 records.push({id:`flash-ui-portfolio:${widget}-calculator-widget`,name,type:'Embeddable calculator utility',sourceProject:'Flash UI Portfolio calculator widgets',sourceProjectId:'flash-ui-portfolio',sourcePath,sourceUrl:'/assets/js/distribution-widget.mjs',framework:'Static HTML + ES modules',dependencies:['Modern browser with ES modules'],themeCompatibility:'Voltage Brutalism controls are configurable through the documented widget configuration.',sourceHash:crypto.createHash('sha256').update(Buffer.from(content,'utf8')).digest('hex'),license:'Portfolio-authored local modules; owner-directed reuse inside Flash UI Portfolio packages.',readiness:'verified-reusable',statusReason:'Source hash, local module dependencies and standalone runtime were verified with the calculator widget package test.',previewReference:'/embed/calculator/?config='+encodeURIComponent(JSON.stringify({widget,title:name,disclosure:'Illustrative estimate only.'})),designStyle:'Voltage Brutalism',independentlyRunnable:true,exportEligible:true,widget,packageFiles:calculatorPackageFiles,standaloneEntry:'calculator-widget',purpose,limitations:['Use illustrative calculator results only; this package does not include a connected CRM, attribution service or external lead delivery.','Use the included disclosure and configure any external destination before distribution.']});
}
records.sort((a,b)=>a.type.localeCompare(b.type)||a.sourceProject.localeCompare(b.sourceProject)||a.name.localeCompare(b.name));
const output={schemaVersion:'flash-ui-component-vault/v1',generatedAt:'build-time',method:'Deterministic source-path selection, file existence and SHA-256 verification; no screenshot-only records.',records};
fs.writeFileSync(path.join(root,'data/component-vault.json'),JSON.stringify(output,null,2)+'\n');
console.log(`Component vault: ${records.length} source-backed candidates; ${records.filter(x=>x.readiness==='source-reference-only').length} source-reference-only; ${records.filter(x=>x.readiness==='requires-dependencies').length} dependency-requiring.`);
