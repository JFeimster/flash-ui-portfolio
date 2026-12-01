import {normalizeBuild,compatibilityFor,safeRemoteEndpoint} from './capability-build-profile-core.mjs';
const MCP_TYPES=['mcp-server-new','mcp-connection','hybrid-agent-mcp'];
const TOOL_TYPES=['mcp-server-new','hybrid-agent-mcp','tool-function'];
const AGENT_TYPES=['ai-agent','agent-team','hybrid-agent-mcp'];
const json=x=>JSON.stringify(x,null,2)+'\n';
const title=s=>String(s||'').replace(/[\r\n]/g,' ').trim();
const safeText=s=>String(s||'').replace(/\u0000/g,'');
function entry(path,group='generated',reason='',condition=true){return {path,group,reason,include:condition};}
export function artifactPlan(input){
 const m=normalizeBuild(input),type=m.productType,targets=m.targetPlatforms;
 const hasOpenAI=targets.some(p=>p==='chatgpt'||p==='codex');
 const hasSkill=type==='agent-skill'||m.components.includes('skill');
 const isMCP=MCP_TYPES.includes(type)||m.components.includes('mcp');
 const hasTools=TOOL_TYPES.includes(type)||m.components.includes('tools')||isMCP;
 const isAgent=AGENT_TYPES.includes(type)||m.components.includes('agent');
 const isPlugin=type==='plugin';
 const realConfig=type==='mcp-connection'&&m.sourceStatus==='existing-running-server'&&['streamable-http','legacy-sse'].includes(m.transport)&&safeRemoteEndpoint(m.endpoint);
 const files=[
  entry('README.md','required','Scope and implementation status'),
  entry('COMPATIBILITY.md','required','Platform-specific limitations and source provenance'),
  entry('VALIDATION.json','required','Deterministic machine-readable report'),
  entry('VALIDATION-REPORT.md','required','Human-readable evidence report'),
  entry('REQUIRED-SOURCE-AND-PERMISSIONS.md','required','Missing original source and scopes'),
  entry('plugin.json','required','OpenAI Agent Plugins manifest (one for ChatGPT and Codex)',hasOpenAI),
  entry('skills/'+m.id+'/SKILL.md','required','Approved skill instructions only',hasSkill&&Boolean(m.skillInstructions.trim()||m.sourceStatus==='original-source-supplied'&&m.source.trim())),
  entry('docs/SKILL-SOURCE-REQUIREMENTS.md','missing','Skill source instructions are missing',hasSkill&&!m.skillInstructions.trim()&&m.sourceStatus!=='original-source-supplied'),
  entry('MCP-SCAFFOLD.md','generated-draft','MCP design is not an executable backend',isMCP&&type!=='mcp-connection'),
  entry('TOOL-CONTRACTS.json','generated-draft','Proposed tool schemas, not callable operations',hasTools),
  entry('TEST-PLAN.md','generated-draft','Unexecuted scenarios and evidence needed',isMCP||hasTools||isAgent||type==='api-connector'||type==='webhook-handler'),
  entry('docs/MCP-TRANSPORT-PLAN.md','generated-draft','Transport configuration and handshake blockers',isMCP),
  entry('docs/PERMISSIONS-MATRIX.md','generated-draft','Source access and approved scopes',isMCP||type==='api-connector'||isAgent||isPlugin),
  entry('docs/MCP-CONNECTION-PLAN.md','generated-draft','Existing server ownership, transport and scopes',type==='mcp-connection'),
  entry('mcp.json','source-provided','Real endpoint supplied, syntax checked but not connected',realConfig&&hasOpenAI),
  entry('mcp.json','blocked','Cannot generate a valid connection from an unverified or absent endpoint',isMCP&&hasOpenAI&&!realConfig),
  entry('server/*','blocked','Executable MCP backend not supplied; cannot generate fictional runtime',type==='mcp-server-new'||type==='hybrid-agent-mcp'),
  entry('docs/PLUGIN-COMPONENTS.md','generated-draft','Selected plugin components',isPlugin),
  entry('AGENT-SPEC.md','generated-draft','Agent specification only; not an executable agent',isAgent),
  entry('API-CONTRACT.md','generated-draft','API integration specification',type==='api-connector'),
  entry('WEBHOOK-CONTRACT.md','generated-draft','Event handler design with safety requirements',type==='webhook-handler'),
  entry('WORKFLOW-SPEC.md','generated-draft','Workflow, approval and retry requirements',type==='workflow-automation'),
  entry('TOOL-SPEC.md','generated-draft','Callable tool design pending implementation',type==='tool-function'),
  entry('CLI-SPEC.md','generated-draft','CLI safety/command reference; not executable source',type==='cli-script'),
  entry('AGENT-TEAM-SPEC.md','generated-draft','Agent delegation and orchestration design',type==='agent-team'),
  entry('targets/claude-code/.claude-plugin/plugin.json','generated-draft','Claude Code manifest; validate separately',isPlugin&&targets.includes('claude-code')),
  entry('targets/claude-code/.mcp.json','blocked','Actual Claude MCP configuration is missing',isPlugin&&targets.includes('claude-code')&&m.components.includes('mcp')&&!realConfig),
  entry('targets/opencode/IMPLEMENTATION-SPEC.md','generated-draft','OpenCode runtime source cannot be fabricated',isPlugin&&targets.includes('opencode')),
  entry('targets/powershell/MODULE-SPEC.md','generated-draft','PowerShell script/module plan; executable script not provided',targets.includes('powershell')),
 ];
 const dedup=new Set();return files.filter(x=>x.include&&(!dedup.has(x.path)||(x.group==='blocked'&&!dedup.has(x.path)))).filter(x=>{if(dedup.has(x.path))return false;dedup.add(x.path);return true}).map(({include,...x})=>({...x,exportable:!['missing','blocked'].includes(x.group)}));
}
function toolEntries(m){return m.tools.map(t=>({name:t.name,description:t.description||'',status:'proposed-unimplemented',inputSchema:t.inputSchema||null,outputSchema:t.outputSchema||null,permissions:'unknown',tests:'not-run'}))}
function matrix(m){return '# Permissions matrix — draft\n\n| Item | Status | Source |\n|---|---|---|\n| Data access permissions | '+(m.permissions.trim()?'Operator-supplied (unverified)':'Not supplied')+' | '+(m.permissions.trim()?safeText(m.permissions).replace(/\n/g,'; ').replace(/\|/g,'/').slice(0,250):'None')+' |\n| Tenant and account scope | '+(m.tenantScope.trim()?'Operator-supplied (unverified)':'Not supplied')+' | '+(m.tenantScope.trim()?safeText(m.tenantScope).replace(/\n/g,'; ').replace(/\|/g,'/').slice(0,250):'None')+' |\n| Financial writes | **Not authorized by package generation** | No external actions are executed |\n\nDo not paste tokens or private account records into this package.\n';}
function testPlan(m){return '# Test plan — NOT EXECUTED\n\n## Required checks\n\n- Verify each selected component against documented schema and runtime.\n- Validate tenant scope, source permissions and authenticated identity.\n- Verify read-only operations with authorized fixtures and evidence links.\n- Verify that external writes/notifications require specific human approval.\n- Verify that missing coverage, time zones, currencies and dates are surfaced.\n\n## Proposed tool scenarios\n\n'+(m.tools.length?m.tools.map(t=>'- `'+t.name+'`: input/output schema, missing data, authorization denial, tenant isolation and error fixture. **Not tested.**').join('\n'):'- No tool contracts provided.')+'\n\n## Evidence received\n\n'+(m.testing.trim()?'Operator-provided (not independently verified):\n\n'+safeText(m.testing):'None. No tests or live handshakes have been run.')+'\n';}
function planTransport(m){return '# MCP transport plan\n\nSelected transport: **'+(m.transport||'not-selected')+'**\n\nEndpoint status: '+(m.endpoint.trim()?'Provided by operator; no handshake performed.':'No server URL provided.')+'\n\nRequirements:\n- Choose Streamable HTTP or local stdio based on actual server implementation and client support.\n- Do not invent command arguments, hosted endpoints or auth.\n- Verify transport, ownership, scopes and tool listing independently before claiming connectivity.\n- Treat SSE only as legacy where documented.\n';}
function plainSpec(name,m,body=''){return '# '+name+' — DESIGN DRAFT\n\n**Not a deployed or runnable capability.**\n\nProduct: '+m.name+'\nPurpose: '+(m.description||'Not provided')+'\nSource: '+m.sourceStatus+'\n\n'+body+'\n';}
function baseFiles(m,plan){
 const files={};const docs=plan.filter(x=>x.exportable).map(x=>x.path);
 for(const {path} of plan.filter(x=>x.exportable)){
  if(path==='plugin.json')files[path]=json({$schema:'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',name:m.id,version:m.version,description:m.description||'Source-limited capability draft'});
  else if(path.endsWith('/SKILL.md'))files[path]='---\nname: '+m.id+'\ndescription: '+title(m.description||'Follow operator-approved instructions').replace(/:/g,' ').slice(0,160)+'\n---\n\n# '+title(m.name)+'\n\n'+(m.skillInstructions.trim()||m.source.trim())+'\n';
  else if(path==='mcp.json')files[path]=json({$schema:'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',mcpServers:{[m.id]:{type:m.transport==='legacy-sse'?'sse':'streamable-http',url:m.endpoint}}});
  else if(path==='MCP-SCAFFOLD.md')files[path]=plainSpec('MCP Server',m,'## Intended tools\n'+m.tools.map(t=>'- '+t.name+': '+(t.description||'no verified implementation')).join('\n')+'\n\n## Implementation required\n- Import original provider schemas and scopes.\n- Implement server with authorization, validation and audit logs.\n- Verify tooling and transport; do not assume a server exists.');
  else if(path==='TOOL-CONTRACTS.json')files[path]=json({schema:'flash-ui-tool-contract-drafts/v1',sourceStatus:m.sourceStatus,executionStatus:'unimplemented',tools:toolEntries(m)});
  else if(path==='TEST-PLAN.md')files[path]=testPlan(m);
  else if(path==='docs/MCP-TRANSPORT-PLAN.md')files[path]=planTransport(m);
  else if(path==='docs/PERMISSIONS-MATRIX.md')files[path]=matrix(m);
  else if(path==='docs/MCP-CONNECTION-PLAN.md')files[path]=plainSpec('MCP Connection',m,'Transport: '+m.transport+'\nEndpoint: '+(m.endpoint||'NOT SUPPLIED')+'\n\nNo connectivity or server ownership verification performed.');
  else if(path==='docs/PLUGIN-COMPONENTS.md')files[path]=plainSpec('Plugin components',m,'Components selected: '+(m.components.join(', ')||'None selected')+'\nPlatform-specific features must be verified.');
  else if(path==='AGENT-SPEC.md')files[path]=plainSpec('AI Agent',m,'## Source instructions\n'+(m.source||'Not supplied')+'\n\n## Runtime\n'+(m.runtime||'Not supplied'));
  else if(path==='API-CONTRACT.md')files[path]=plainSpec('API Connector',m,'## Provider contracts\n'+(m.providerDocs||'Not supplied')+'\n\n## Permissions\n'+(m.permissions||'Not supplied'));
  else if(path==='WEBHOOK-CONTRACT.md')files[path]=plainSpec('Webhook',m,'Event schema, signatures, replay protection, authentication and destination policy must be supplied.');
  else if(path==='WORKFLOW-SPEC.md')files[path]=plainSpec('Workflow',m,'## Intended workflow\n'+(m.source||'Not supplied')+'\n\nNo workflow scheduler or event subscriptions have been activated.');
  else if(path==='TOOL-SPEC.md')files[path]=plainSpec('Tool',m,'## Proposed tools\n'+m.tools.map(t=>'- '+t.name+' — '+(t.description||'no original contract supplied')).join('\n'));
  else if(path==='CLI-SPEC.md')files[path]=plainSpec('CLI',m,'## Runtime\n'+(m.runtime||'Not supplied')+'\n\nExecutable source code and tests must be supplied or implemented separately.');
  else if(path==='AGENT-TEAM-SPEC.md')files[path]=plainSpec('Agent Team',m,'## Delegation design\n'+(m.source||'Not supplied'));
  else if(path==='targets/claude-code/.claude-plugin/plugin.json')files[path]=json({name:m.id,description:m.description||'Draft plugin',version:m.version});
  else if(path==='targets/opencode/IMPLEMENTATION-SPEC.md')files[path]=plainSpec('OpenCode plugin',m,'OpenCode-specific source and runtime API contracts require implementation and tests.');
  else if(path==='targets/powershell/MODULE-SPEC.md')files[path]=plainSpec('PowerShell module',m,'PowerShell source, module manifest, compatible runtime, execution policy and Pester tests are still required.');
  else if(path==='docs/SKILL-SOURCE-REQUIREMENTS.md')files[path]=plainSpec('Skill source requirement',m,'Original approved instructions are missing.');
 }
 return files;
}
export function generateDraftFiles(input,{validation,report,requiredSource}={}){
 const m=normalizeBuild(input),plan=artifactPlan(m),files=baseFiles(m,plan),compat=compatibilityFor(m);
 const v=validation||{schema:'flash-ui-validation/v1',readiness:'concept-only',checks:[]};
 files['VALIDATION.json']=json(v);
 files['VALIDATION-REPORT.md']=report||'# Validation report\n\nValidation was not executed.\n';
 files['REQUIRED-SOURCE-AND-PERMISSIONS.md']=requiredSource||'# Missing source / permissions\n\nNot evaluated.\n';
 files['COMPATIBILITY.md']='# Compatibility and limitations\n\nSource stage: '+m.sourceStatus+'\n\n'+compat.map(c=>'- **'+c.platform+'** — '+c.support+': '+c.reason).join('\n')+'\n\nNo installation, runtime execution, provider authentication, deployment or publication was performed.\n';
 files['README.md']='# '+(m.name||m.id)+'\n\n**Status: DRAFT / NOT DEPLOYED**\n\n'+(m.description||'No description')+'\n\nProduct type: '+m.productType+'\nTarget platforms: '+m.targetPlatforms.join(', ')+'\n\nGenerated files are source-limited designs unless evidence states otherwise.\n\nExport inventory:\n'+Object.keys(files).sort().map(p=>'- `'+p+'`').join('\n')+'\n';
 return {files,plan};
}
