const encoder=new TextEncoder();
const bytes=value=>typeof value==='string'?encoder.encode(value):new Uint8Array(value);
const digest=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(value)))].map(x=>x.toString(16).padStart(2,'0')).join('');
export const reusableComponent=record=>record?.readiness==='verified-reusable'&&record?.exportEligible===true&&Array.isArray(record.packageFiles)&&record.packageFiles.length>0;
export async function componentPackage(record,readSource,{validateFiles}={}){
 if(!reusableComponent(record))throw Error('This component is source-reference-only until rights, dependencies and runtime evidence support reuse.');
 const files=[];
 for(const item of record.packageFiles){const source=String(item.source||'');if(!(/^\/assets\/js\/[a-z0-9_.-]+$/i.test(source)||source==='/assets/css/distribution-widget.css'))throw Error('Component package contains an unapproved source path.');const content=await readSource(source);files.push({name:item.name,source,bytes:content});}
 if(record.standaloneEntry==='calculator-widget')files.unshift({name:'index.html',bytes:`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${record.name}</title><link rel="stylesheet" href="distribution-widget.css"><main id="widget"></main><script type="application/json" id="widget-config">${JSON.stringify({widget:record.widget,title:record.name,disclosure:'Illustrative estimate only.'}).replace(/</g,'\\u003c')}</script><script type="module" src="distribution-widget.mjs"></script>`});
 const manifest={schema:'flash-ui-component-package/v1',component:{id:record.id,name:record.name,sourceProject:record.sourceProject,sourcePath:record.sourcePath,sourceHash:record.sourceHash,readiness:record.readiness,license:record.license},entryPoint:record.standaloneEntry?'index.html':null,dependencies:record.dependencies||[],limitations:record.limitations||[],files:[]};
 for(const file of files)manifest.files.push({name:file.name,source:file.source||'',size:bytes(file.bytes).length,sha256:await digest(file.bytes)});
 const readme=`# ${record.name}\n\nStatus: verified reusable inside this portfolio package workflow.\n\nSource: ${record.sourceProject} — ${record.sourcePath}\nRights: ${record.license}\n\n## Setup\n${record.standaloneEntry?'Open index.html through a local HTTP server such as `python -m http.server 4173`. No external service is required.':'Import the ES module from the included file. It exposes deterministic browser-safe calculation helpers.'}\n\n## Dependencies\n${(record.dependencies||[]).join(', ')||'No external dependencies.'}\n\n## Limits\n${(record.limitations||[]).join('\n')||'Use only with the documented package context.'}\n`;
 files.push({name:'README.md',bytes:readme},{name:'component-manifest.json',bytes:JSON.stringify(manifest,null,2)});
 validateFiles?.(files);return files;
}
