// Batch 29A: pure normalization. Does not contact external systems or infer authentic source.
export const LEGACY_MODES=Object.freeze({skill:'agent-skill','mcp-scaffold':'mcp-server-new','remote-mcp':'mcp-connection',agent:'ai-agent',webhook:'webhook-handler'});
export const PRODUCT_TYPES=Object.freeze(['plugin','agent-skill','mcp-server-new','mcp-connection','ai-agent','agent-team','tool-function','api-connector','workflow-automation','webhook-handler','cli-script','hybrid-agent-mcp']);
export const PLATFORMS=Object.freeze(['chatgpt','codex','claude-code','claude','opencode','powershell','cursor','gemini-cli','github-copilot','generic-agent-skill','standalone-mcp','neutral-spec']);
export const QUESTION_LABELS={source:'Source instructions',skillInstructions:'Skill instructions',skillExamples:'Example tasks',components:'Components',toolContracts:'Proposed tools',transport:'MCP transport',endpoint:'Existing MCP server URL',providerDocs:'Provider documentation',permissions:'Permissions and approved scopes',tenantScope:'Tenant / account boundaries',businessRules:'Accounting and deterministic rules',implementation:'Implementation evidence',runtime:'Runtime and language',testing:'Tests and fixtures'};
export const BASE_QUESTIONS=['name','description','sourceStatus'];
const DEFAULT_PLATFORMS={plugin:['chatgpt','codex'],'agent-skill':['generic-agent-skill'],'mcp-server-new':['neutral-spec'],'mcp-connection':['chatgpt'],'ai-agent':['neutral-spec'],'agent-team':['neutral-spec'],'tool-function':['neutral-spec'],'api-connector':['neutral-spec'],'workflow-automation':['neutral-spec'],'webhook-handler':['neutral-spec'],'cli-script':['powershell'],'hybrid-agent-mcp':['chatgpt','codex']};
const QUESTIONS={plugin:['components','source','permissions','testing'],'agent-skill':['source','skillInstructions','skillExamples'],'mcp-server-new':['toolContracts','transport','providerDocs','permissions','tenantScope','businessRules','implementation','testing'],'mcp-connection':['transport','endpoint','providerDocs','permissions','tenantScope','testing'],'ai-agent':['source','permissions','runtime','testing'],'agent-team':['source','runtime','permissions','testing'],'tool-function':['toolContracts','providerDocs','permissions','testing'],'api-connector':['providerDocs','permissions','tenantScope','testing'],'workflow-automation':['source','permissions','runtime','testing'],'webhook-handler':['source','providerDocs','permissions','testing'],'cli-script':['source','runtime','testing'],'hybrid-agent-mcp':['source','components','toolContracts','transport','providerDocs','permissions','tenantScope','runtime','testing']};
const string=v=>typeof v==='string'?v:'';
const slug=s=>string(s).trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64);
export {slug};
const unique=values=>[...new Set(values)];
export function parseProposedTools(raw){
 if(Array.isArray(raw))return raw.filter(x=>x&&/^[a-z][a-z0-9_]*$/.test(x.name||'')).map(x=>({name:x.name,description:string(x.description),status:'proposed',inputSchema:x.inputSchema||null,outputSchema:x.outputSchema||null}));
 // Parse only an explicitly marked proposed-tools inventory, not random function-like words in instructions.
 const marker=/PROPOSED TOOLS|PROPOSED MCP TOOL CONTRACTS|Proposed only:/i;
 if(!marker.test(string(raw)))return [];
 const names=[...string(raw).matchAll(/\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g)].map(m=>m[0]);
 return unique(names).slice(0,30).map(name=>({name,description:'',status:'proposed',inputSchema:null,outputSchema:null}));
}
export function normalizeBuild(input={}){
 const productType=PRODUCT_TYPES.includes(input.productType)?input.productType:LEGACY_MODES[input.mode]||'agent-skill';
 const rawPlatforms=Array.isArray(input.targetPlatforms)?input.targetPlatforms.filter(p=>PLATFORMS.includes(p)):null;
 const targetPlatforms=rawPlatforms?.length?unique(rawPlatforms):[...DEFAULT_PLATFORMS[productType]];
 const tools=parseProposedTools(Array.isArray(input.tools)?input.tools:input.contracts||'');
 const components=unique((Array.isArray(input.components)?input.components:[]).filter(v=>['skill','mcp','tools','agent','webhook'].includes(v)));
 const sourceStatus=['concept-only','original-source-supplied','existing-server-source','existing-running-server'].includes(input.sourceStatus)?input.sourceStatus:'concept-only';
 return {
  name:string(input.name).trim(),id:slug(input.packageIdentity||input.name)||'untitled-capability',version:/^\d+\.\d+\.\d+$/.test(input.version||'')?input.version:'0.1.0',description:string(input.description).trim(),
  productType,targetPlatforms,sourceStatus,components,tools,
  instructions:string(input.instructions),source:string(input.source||input.instructions),skillInstructions:string(input.skillInstructions),skillExamples:string(input.skillExamples),
  endpoint:string(input.endpoint||input.mcpUrl),transport:string(input.transport||'not-selected'),providerDocs:string(input.providerDocs||input.knowledge),permissions:string(input.permissions),tenantScope:string(input.tenantScope),businessRules:string(input.businessRules),runtime:string(input.runtime),testing:string(input.testing),
  sourceRequirements:Array.isArray(input.sourceRequirements)?input.sourceRequirements.filter(x=>typeof x==='string').slice(0,50):[],
  assetId:string(input.assetId),sourceType:string(input.sourceType),sourceReference:input.sourceReference&&typeof input.sourceReference==='object'?{...input.sourceReference}:null,
  optionalFiles:Array.isArray(input.optionalFiles)?input.optionalFiles.filter(x=>typeof x==='string'):[]
 };
}
export function questionsFor(build){
 const m=normalizeBuild(build);let q=[...BASE_QUESTIONS,...QUESTIONS[m.productType]];
 if(m.productType==='plugin'&&m.components.includes('mcp'))q=[...q,...QUESTIONS['mcp-connection'].filter(x=>x!=='endpoint'),'endpoint'];
 if(m.productType==='plugin'&&m.components.includes('skill'))q.push('skillInstructions','skillExamples');
 if(m.productType==='plugin'&&m.components.includes('tools'))q.push('toolContracts');
 if(m.targetPlatforms.includes('powershell'))q.push('runtime');
 return unique(q);
}
export function compatibilityFor(build){
 const m=normalizeBuild(build);return m.targetPlatforms.map(id=>{
  let support='specification-only',reason='Platform-specific runnable package generation is not enabled without validated source.';
  if(['chatgpt','codex'].includes(id)&&['plugin','agent-skill','mcp-server-new','mcp-connection','ai-agent','hybrid-agent-mcp'].includes(m.productType)){support='draft-package';reason='Shared Agent Plugins draft; runtime, schema and connection evidence remain separately gated.'}
  else if(id==='claude-code'&&m.productType==='plugin'){support='draft-package';reason='Claude Code manifest draft only; no runtime verification.'}
  else if(id==='generic-agent-skill'&&m.productType==='agent-skill'){support='draft-package';reason='Skill format generated from approved instructions only.'}
  else if(id==='neutral-spec'||id==='standalone-mcp'){support='specification-only';reason='Specification and validation documents, not executable transport.'}
  return {platform:id,support,reason,verified:false};
 });
}
export function prefillBuildFromIdea(idea){
 return normalizeBuild({name:idea.id,description:idea.description,productType:LEGACY_MODES[idea.mode]||'mcp-server-new',targetPlatforms:['neutral-spec'],sourceStatus:'concept-only',assetId:idea.id,sourceType:'library-concept',tools:idea.tools||[],instructions:[`# DRAFT PRODUCT SPECIFICATION: ${idea.title}`,'Source: concept library; not implemented.','Objective: '+(idea.functionalSpec?.objective||''),'Inputs: '+(idea.functionalSpec?.inputs||[]).join(', '),'Outputs: '+(idea.functionalSpec?.outputs||[]).join(', '),'Guardrails: '+(idea.functionalSpec?.guardrails||[]).join('; ')].join('\n\n'),sourceRequirements:idea.sourceRequirements||[],providerDocs:'',businessRules:'',permissions:'',tenantScope:''});
}
export function hasSensitiveValue(value){
 return /sk-(?:proj-)?[a-z0-9_-]{12,}|github_pat_[a-z0-9_]{12,}|gh[pousr]_[a-z0-9]{12,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*[:=]\s*["']?[^\s"']{8,}/i.test(string(value));
}
export function safeRemoteEndpoint(raw){
 try{const u=new URL(raw);if(u.username||u.password||u.hash)return false;if(u.protocol==='https:')return !/(^|\.)example\.(com|org|net)$|^your[-.]/i.test(u.hostname);return u.protocol==='http:'&&['localhost','127.0.0.1','::1','[::1]'].includes(u.hostname)}catch{return false}
}
