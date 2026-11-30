#!/usr/bin/env node
// Thin local adapter around the existing Distribution Factory and ZIP exporter.
// No network requests, new package format, or committed generated ZIPs.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {WIDGETS,WIDGET_FILES,normalizeDistribution,distributionPackage,commercializationBrief} from '../assets/js/asset-distribution-core.mjs';
import {createZip,validateStoredZip} from '../assets/js/zip-store.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const defaultDirectory=path.join(root,'data','distribution-presets','batch-54');
const allowed=new Set([...WIDGET_FILES.map(name=>'/assets/js/'+name),'/assets/css/distribution-widget.css']);
const loadText=async source=>{
 if(!allowed.has(source))throw Error('Unexpected widget source: '+source);
 return (await fs.readFile(path.join(root,source.slice(1)),'utf8')).replace(/\r\n?/g,'\n');
};
export async function preparePresetExports({directory=defaultDirectory,origin='https://flash-ui-portfolio.vercel.app'}={}){
 const names=(await fs.readdir(directory,{withFileTypes:true})).filter(x=>x.isFile()&&/^[a-z0-9-]+\.json$/.test(x.name)).map(x=>x.name).sort();
 if(!names.length)throw Error('No campaign preset JSON files found.');
 const output=[];
 for(const name of names){
  const stem=name.slice(0,-5),text=await fs.readFile(path.join(directory,name),'utf8');
  if(Buffer.byteLength(text)>100000)throw Error('Campaign file exceeds 100 KB: '+name);
  const raw=JSON.parse(text);
  if(raw.version!==1)throw Error('Unsupported campaign schema: '+name);
  const c=normalizeDistribution(raw);
  if(!c.disclosure||c.captureMode!=='not-connected'||c.cta||c.leadDestination||c.logo||c.partner||c.affiliate)throw Error('Presets must have disclosure and no external destinations or tracking: '+name);
  if(raw.widget&&!c.widget)throw Error('Unknown widget: '+name);
  if(c.widget&&c.asset!==WIDGETS[c.widget].route)throw Error('Widget source mismatch: '+name);
  output.push({name:stem+'.campaign.json',bytes:Buffer.from(JSON.stringify(c,null,2)+'\n')});
  if(!c.widget){
   if(!c.asset.startsWith('/sites/'))throw Error('Unknown reference source: '+name);
   output.push({name:stem+'.reference.md',bytes:Buffer.from(c.brief||commercializationBrief(c))});
   continue;
  }
  for(const type of ['website-embed','standalone-tool']){
   const files=await distributionPackage(c,type,{origin,loadText,entry:WIDGETS[c.widget]});
   const zip=createZip(files);
   await validateStoredZip(zip,files);
   output.push({name:stem+'-'+type+'.zip',bytes:Buffer.from(await zip.arrayBuffer())});
  }
 }
 return output;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const index=process.argv.indexOf('--out');
 if(index<0||!process.argv[index+1]||process.argv.length!==4)throw Error('Usage: node scripts/export-distribution-presets.mjs --out <new-directory-outside-repository>');
 const out=path.resolve(process.argv[index+1]);
 const parent=await fs.realpath(path.dirname(out));
 const destination=path.join(parent,path.basename(out));
 const realRoot=await fs.realpath(root);
 const relative=path.relative(realRoot,destination);
 if(relative===''||(!path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep)))throw Error('Export to a new directory outside the repository; do not commit generated ZIPs.');
 const files=await preparePresetExports();
 await fs.mkdir(destination); // Refuse an existing target; never overwrite files.
 for(const file of files)await fs.writeFile(path.join(destination,file.name),file.bytes,{flag:'wx'});
 console.log(JSON.stringify({status:'generated-and-zip-validated',directory:destination,files:files.map(f=>({name:f.name,bytes:f.bytes.length})),note:'Reference briefs are not runnable exports. Independent runtime acceptance is separate.'},null,2));
}
