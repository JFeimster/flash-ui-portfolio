/* Read-only, best-effort federated search. Not live until this file is deployed.
 * No secret is accepted from a client. Auth-required skills.sh remains gated.
 */
const cache=new Map(),lastIp=new Map(),TTL=180000;
const known=['mcp-official','github','skills-sh'];
const message=(id,status,detail='')=>({id,status,coverage:'public metadata only',limitations:detail,lastChecked:new Date().toISOString()});
function mcpEntries(data){return (Array.isArray(data?.servers)?data.servers:[]).slice(0,30).flatMap(item=>{
 const s=item.server||item;if(!s.name)return [];
 const repo=/^https:\/\/github\.com\/[a-z\d_.-]+\/[a-z\d_.-]+/i.test(s.repository?.url||'')?s.repository.url:null;
 return [{id:'mcp-official:'+s.name,title:s.title||s.name,description:s.description||'',kind:'mcp-server-new',platforms:[],source:{id:'mcp-official',url:repo||'https://registry.modelcontextprotocol.io/',repository:repo},publisher:s.name.split('/')[0],trust:{officialPublisher:false,auditStatus:'not-checked',license:'unknown'},importState:'external-reference-not-imported'}];
});}
function gitEntries(data){return (Array.isArray(data?.items)?data.items:[]).slice(0,25).flatMap(r=>{
 if(!r.full_name||!/^https:\/\/github\.com\//.test(r.html_url||''))return [];
 return [{id:'github:'+r.full_name,title:r.name||r.full_name,description:r.description||'',kind:'repository',platforms:[],source:{id:'github',url:r.html_url,repository:r.html_url},publisher:r.owner?.login||'',trust:{officialPublisher:false,auditStatus:'not-checked',license:r.license?.spdx_id||'unknown'},importState:'external-reference-not-imported',updatedAt:r.updated_at||null,stars:r.stargazers_count||0}];
});}
async function getJSON(url,headers={}){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),6000);
 try{const r=await fetch(url,{method:'GET',headers:{'Accept':'application/json',...headers},signal:ctrl.signal,redirect:'error'});
  if(!r.ok){const e=new Error('HTTP '+r.status);e.code=r.status===403||r.status===429?'RATE_LIMIT':'UPSTREAM_UNAVAILABLE';throw e;}
  const len=Number(r.headers.get('content-length')||'0');if(len>1e6)throw Error('Response too large');
  const text=await r.text();if(text.length>1e6)throw Error('Response too large');return JSON.parse(text);
 }finally{clearTimeout(timer)}
}
async function searchSource(id,q){
 if(id==='skills-sh')return {results:[],status:message(id,'requires-config','Vercel OIDC authorization not configured by this service; use official directory link. No speculative authentication requests.')};
 try{
  if(id==='mcp-official'){
   const d=await getJSON('https://registry.modelcontextprotocol.io/v0.1/servers?search='+encodeURIComponent(q)+'&version=latest&limit=30');return {results:mcpEntries(d),status:message(id,'connected')};
  }
  if(id==='github'){
   const token=process.env.GITHUB_TOKEN;const d=await getJSON('https://api.github.com/search/repositories?q='+encodeURIComponent(q)+'&sort=best-match&per_page=25',{'User-Agent':'flash-ui-capability-discovery','X-GitHub-Api-Version':'2022-11-28',...(token?{'Authorization':'Bearer '+token}:{})});return {results:gitEntries(d),status:message(id,'connected',token?'Authenticated read-only metadata':'Unauthenticated public search; rate limits apply')};
  }
 }catch(e){return {results:[],status:message(id,e.code==='RATE_LIMIT'?'degraded':'unavailable',e.code||'UPSTREAM_UNAVAILABLE')};}
 return {results:[],status:message(id,'unavailable','Unsupported source')};
}
module.exports=async function handler(req,res){
 res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','private, max-age=0');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'METHOD_NOT_ALLOWED'});}
 const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim().slice(0,100);
 const now=Date.now(),stamp=lastIp.get(ip)||0;if(now-stamp<300)return res.status(429).json({error:'RATE_LIMIT'});lastIp.set(ip,now);
 if(lastIp.size>4000){for(const [k,v] of lastIp)if(now-v>60000)lastIp.delete(k)}
 const q=String(req.query.q||'').trim().slice(0,120);if(q.length<3)return res.status(400).json({error:'QUERY_TOO_SHORT',sourceStatuses:[]});
 const requested=String(req.query.sources||'mcp-official,github,skills-sh').split(',').filter(s=>known.includes(s));const sources=[...new Set(requested)].slice(0,3);
 if(!sources.length)return res.status(400).json({error:'NO_SUPPORTED_SOURCES',sourceStatuses:[]});
 const key=JSON.stringify([q.toLowerCase(),sources.sort()]);const hit=cache.get(key);if(hit&&now-hit.at<TTL)return res.status(200).json({...hit.body,cachedAt:new Date(hit.at).toISOString()});
 const parts=await Promise.all(sources.map(s=>searchSource(s,q)));
 const body={query:q,results:parts.flatMap(p=>p.results),sourceStatuses:parts.map(p=>p.status),nextCursor:null,cachedAt:null};
 cache.set(key,{at:now,body});if(cache.size>150){const oldest=cache.keys().next().value;cache.delete(oldest)}
 return res.status(200).json(body);
};
