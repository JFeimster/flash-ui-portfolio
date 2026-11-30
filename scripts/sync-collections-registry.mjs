#!/usr/bin/env node
// Source-derived counts for the existing collections registry. Read-only unless --write.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,'data/collections-registry.json');
const registry=JSON.parse(fs.readFileSync(file,'utf8'));
if(registry.schema!=='flash-ui-collections/v1'||!Array.isArray(registry.collections))throw Error('Invalid collections registry schema.');
const seen=new Set(),perCollection=[],seenIdeas=new Set();
for(const group of registry.collections){
 if(!group?.id||seen.has(group.id))throw Error('Missing or duplicate collection ID: '+group?.id);
 seen.add(group.id);
 if(typeof group.dataPath!=='string'||!/^\/data\/(?:collections\/)?[a-z0-9-]+\.json$/.test(group.dataPath))throw Error('Unsafe collection source path for '+group.id);
 const sourceFile=path.resolve(root,group.dataPath.slice(1));
 if(!sourceFile.startsWith(path.join(root,'data')+path.sep))throw Error('Collection path escapes data folder.');
 const catalog=JSON.parse(fs.readFileSync(sourceFile,'utf8'));
 if(!Array.isArray(catalog.entries))throw Error('Collection has no entries array: '+group.id);
 const unique=new Set();
 for(const item of catalog.entries){
  if(!item?.id||unique.has(item.id))throw Error('Duplicate or missing idea in '+group.id+': '+item?.id);
  unique.add(item.id);
  if(seenIdeas.has(item.id))throw Error('Duplicate global idea ID: '+item.id);
  seenIdeas.add(item.id);
 }
 const count=catalog.entries.length,workingCount=catalog.entries.filter(x=>x.status==='functional-prototype').length;
 if(catalog.count!==undefined&&catalog.count!==count)throw Error('Collection file count disagrees with entries array: '+group.id);
 perCollection.push({id:group.id,count,workingCount,previousCount:group.count,previousWorkingCount:group.workingCount});
}
const total=perCollection.reduce((sum,x)=>sum+x.count,0),currentTotal=registry.totalConcepts;
const drift=perCollection.filter(x=>x.count!==x.previousCount||x.workingCount!==(x.previousWorkingCount||0));
if(currentTotal!==total)drift.push({id:'registry-total',previousCount:currentTotal,count:total});
if(process.argv.includes('--write')){
 for(const row of perCollection){
  const group=registry.collections.find(x=>x.id===row.id);
  group.count=row.count;group.workingCount=row.workingCount;
 }
 registry.totalConcepts=total;
 if(drift.length){fs.writeFileSync(file,JSON.stringify(registry,null,2)+'\n');console.log('Updated existing collection count cache: '+perCollection.length+' collections, '+total+' ideas; '+drift.length+' changes.');}
 else console.log('Counts already source-derived and current; no file modified.');
}else{
 if(drift.length)throw Error('Cached registry counts disagree with source: '+JSON.stringify(drift));
 if(process.argv.includes('--json'))console.log(JSON.stringify({status:'verified',collections:perCollection.length,ideas:total,workingTools:perCollection.reduce((n,x)=>n+x.workingCount,0)},null,2));
 else console.log('Collections registry verified: '+perCollection.length+' collections, '+total+' ideas and '+perCollection.reduce((n,x)=>n+x.workingCount,0)+' working tools. No files written.');
}
