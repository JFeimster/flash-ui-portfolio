import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {localSearch,normalizeRegistry,normalizeGithub,dedupeResults,sourceLink} from '../assets/js/capability-discovery-core.mjs';
const require=createRequire(import.meta.url),api=require('../api/capability-discovery.js');
test('local idea search does not require remote source',()=>{
 const r=localSearch([{id:'autonomous-finops',title:'Autonomous FinOps MCP',description:'financial reconciliation',mode:'mcp-scaffold',tools:[]}],'finops');assert.equal(r.length,1);assert.equal(r[0].importState,'local-concept-not-implemented');assert.equal(localSearch([],'x').length,0);
});
test('normalization never infers official publisher status',()=>{
 const r=normalizeRegistry({servers:[{server:{name:'io.github.demo/agent',description:'Demo',repository:{url:'https://github.com/demo/agent'}}}]});assert.equal(r[0].trust.officialPublisher,false);
 const g=normalizeGithub({items:[{full_name:'demo/agent',name:'agent',html_url:'https://github.com/demo/agent',description:'Demo',owner:{login:'demo'},stargazers_count:12}]});assert.equal(g[0].source.id,'github');assert.equal(dedupeResults([...r,...g]).length,1);
});
test('directory search links are safe and explicit',()=>{assert.match(sourceLink('github','agent plugins'),/github.com\/search/);assert.equal(sourceLink('fake','term'),null)});
function response(){return {headers:{},setHeader(k,v){this.headers[k]=v},status(x){this.code=x;return this},json(x){this.body=x;return this}}}
test('endpoint refuses short query and non-GET; no source requests',async()=>{const r=response();await api({method:'GET',headers:{'x-forwarded-for':'test-a'},query:{q:'a'}},r);assert.equal(r.code,400);const other=response();await api({method:'POST',headers:{'x-forwarded-for':'test-b'},query:{}},other);assert.equal(other.code,405)});
test('source adapter degrades independently without inventing skills.sh authentication',async()=>{
 const prev=global.fetch;
 global.fetch=async u=>{
  if(String(u).startsWith('https://registry.modelcontextprotocol.io/'))return {ok:true,headers:{get(){return null}},text:async()=>JSON.stringify({servers:[{server:{name:'io.github.demo/sample',description:'Test sample'}}]})};
  return {ok:false,status:403,headers:{get(){return null}}};
 };
 try{const r=response();await api({method:'GET',headers:{'x-forwarded-for':'unique-29-c'},query:{q:'finops',sources:'mcp-official,github,skills-sh'}},r);assert.equal(r.code,200);assert.equal(r.body.results.length,1);assert.equal(r.body.sourceStatuses.find(x=>x.id==='github').status,'degraded');assert.equal(r.body.sourceStatuses.find(x=>x.id==='skills-sh').status,'requires-config');}finally{global.fetch=prev}
});
