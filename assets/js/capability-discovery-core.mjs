// Read-only discovery helpers. No external installs, copying of code, or provider metadata invention.
const tok=s=>String(s||'').toLowerCase().split(/\s+/).filter(Boolean);
const textOf=e=>[e.title,e.description,e.category,e.buyer,e.kind,...(e.tools||[]).map(t=>t.name)].filter(Boolean).join(' ').toLowerCase();
export function localSearch(ideas=[],query='',{type='all',limit=30}={}){
 const terms=tok(query),matches=(Array.isArray(ideas)?ideas:[]).filter(e=>terms.every(t=>textOf(e).includes(t))&&(['all','mcp-server-new','idea','mcp'].includes(type)||!type));
 return matches.slice(0,limit).map(e=>({id:'flash-ui:'+e.id,title:e.title,description:e.description||'',kind:e.mode==='mcp-scaffold'?'mcp-server-new':e.mode||'idea',platforms:[],source:{id:'flash-ui',url:'/capabilities/ideas/?idea='+encodeURIComponent(e.id),repository:null},publisher:'Flash UI concept library',trust:{officialPublisher:false,auditStatus:'not-checked',license:'unknown'},importState:'local-concept-not-implemented',linkedIdeaId:e.id}));
}
export function normalizeRegistry(raw){
 const list=Array.isArray(raw?.servers)?raw.servers:[];
 return list.map(item=>{
  const s=item.server||item;const name=String(s.name||'');if(!name)return null;
  const link=(s.repository?.url&&/^https:\/\//.test(s.repository.url))?s.repository.url:'https://registry.modelcontextprotocol.io/';
  return {id:'mcp-official:'+name,title:s.title||name,description:s.description||'',kind:'mcp-server-new',platforms:[],source:{id:'mcp-official',url:link,repository:s.repository?.url||null},publisher:name.split('/')[0],trust:{officialPublisher:false,auditStatus:'not-checked',license:'unknown'},importState:'external-reference-not-imported',version:s.version||null};
 }).filter(Boolean);
}
export function normalizeGithub(raw){
 return (Array.isArray(raw?.items)?raw.items:[]).map(r=>{
  if(!r.full_name||!/^https:\/\/github\.com\//.test(r.html_url||''))return null;
  return {id:'github:'+r.full_name,title:r.name||r.full_name,description:r.description||'',kind:'repository',platforms:[],source:{id:'github',url:r.html_url,repository:r.html_url},publisher:r.owner?.login||'',trust:{officialPublisher:false,auditStatus:'not-checked',license:r.license?.spdx_id||'unknown'},importState:'external-reference-not-imported',updatedAt:r.updated_at||null,stars:Number.isFinite(r.stargazers_count)?r.stargazers_count:null};
 }).filter(Boolean);
}
export function canonicalIdentity(r){
 const raw=r?.source?.repository||'';
 try{const u=new URL(raw);if(u.hostname==='github.com'){const parts=u.pathname.replace(/\.git$/,'').split('/').filter(Boolean);if(parts.length>=2)return 'github:'+parts.slice(0,2).join('/').toLowerCase()+':'+(r.skillPath||'');}}catch{}
 return (r?.id||'').toLowerCase();
}
export function dedupeResults(results=[]){
 const found=new Map();for(const r of results){const key=canonicalIdentity(r);if(!found.has(key))found.set(key,{...r,listings:[r.source]});else{const prev=found.get(key);prev.listings.push(r.source);}}
 return [...found.values()];
}
export function rankResults(results,query){
 const terms=tok(query);return [...results].map(r=>({...r,_rank:terms.reduce((s,t)=>s+(String(r.title).toLowerCase().includes(t)?4:0)+(String(r.description).toLowerCase().includes(t)?1:0),0)})).sort((a,b)=>b._rank-a._rank||a.title.localeCompare(b.title)).map(({_rank,...r})=>r);
}
export function sourceLink(id,q){
 const query=encodeURIComponent(q||'');const urls={
  'openai-plugins':'https://chatgpt.com/',
  'claude-plugins':'https://claude.com/marketplace/plugins',
  'skills-sh':'https://skills.sh/',
  'mcp-official':'https://registry.modelcontextprotocol.io/',
  github:'https://github.com/search?q='+query+'&type=repositories',
  'opencode-plugins':'https://opencode.ai/docs/plugins',
  'powershell-gallery':'https://www.powershellgallery.com/'
 };
 return urls[id]||null;
}
export function normalizeFederatedResponse(data){
 const results=Array.isArray(data?.results)?data.results:[];
 return {results:rankResults(dedupeResults(results),data?.query||''),sourceStatuses:Array.isArray(data?.sourceStatuses)?data.sourceStatuses:[]};
}
