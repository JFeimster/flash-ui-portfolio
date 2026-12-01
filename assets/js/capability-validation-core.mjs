import {normalizeBuild,safeRemoteEndpoint,hasSensitiveValue,compatibilityFor} from './capability-build-profile-core.mjs';
import {artifactPlan} from './capability-artifact-core.mjs';
const TOOL_TYPES=['mcp-server-new','mcp-connection','hybrid-agent-mcp','tool-function'];
const ADDITIONAL_SENSITIVE=['instructions','source','skillInstructions','providerDocs','permissions','tenantScope','businessRules','testing','runtime'];
export function evaluateBuild(raw){
 const m=normalizeBuild(raw),plan=artifactPlan(m),checks=[];
 const add=(id,status,message,fixField='',evidence='')=>checks.push({id,status,message,fixField,evidence});
 add('product.identity',m.name?'PASS':'BLOCKED',m.name?'Product name supplied.':'Product name required.','name',m.name?'operator-input':'');
 const credentials=ADDITIONAL_SENSITIVE.some(x=>hasSensitiveValue(m[x]))||hasSensitiveValue(m.endpoint);
 add('secrets.protection',credentials?'BLOCKED':'PASS',credentials?'Potential credential/secret detected. Remove before exporting.':'No secrets matched local pattern screening; this does not guarantee sensitive-data absence.','source');
 add('zip.integrity','NOT_TESTABLE','Generated archive integrity is tested during ZIP export, not when configuring the concept.');
 add('source.provenance',m.sourceStatus==='concept-only'?'NOT_SUPPLIED':'NOT_VERIFIED',m.sourceStatus==='concept-only'?'Original implementation/instructions not supplied; concept only.':'Source status was selected by operator but not independently verified.','source','operator-selection');
 if(['mcp-server-new','mcp-connection','hybrid-agent-mcp'].includes(m.productType)||m.components.includes('mcp')){
  add('mcp.configuration','NOT_VERIFIED','MCP manifest cannot establish a live connection; generated only with a supplied existing endpoint.','endpoint');
  add('mcp.transport',m.transport==='not-selected'?'NOT_SUPPLIED':'NOT_VERIFIED',m.transport==='not-selected'?'MCP transport not selected.':'Transport selected; handshake not performed.','transport',m.transport);
  const eligible=m.sourceStatus==='existing-running-server'&&safeRemoteEndpoint(m.endpoint)&&['streamable-http','legacy-sse'].includes(m.transport);
  add('mcp.server-connection',eligible?'NOT_VERIFIED':'BLOCKED',eligible?'A plausible endpoint was provided; server ownership, auth and handshake NOT verified.':'No eligible existing server connection supplied; mcp.json blocked.','endpoint');
  add('mcp.backend-source',m.sourceStatus==='existing-server-source'?'NOT_VERIFIED':'NOT_SUPPLIED','No runnable backend was inspected or tested in this browser.','implementation');
 }
 if(m.tools.length){
  add('tools.named', 'PASS',m.tools.length+' proposed tool names captured. This is not tool implementation.','toolContracts','idea/source inventory');
  const schemas=m.tools.every(t=>t.inputSchema&&t.outputSchema);
  add('tools.contracts',schemas?'NOT_VERIFIED':'NOT_SUPPLIED',schemas?'Operator-supplied schemas require validation and testing.':'Input/output schemas, permissions or tests missing for proposed tools.','toolContracts');
 }else if(TOOL_TYPES.includes(m.productType)||m.components.includes('tools'))add('tools.missing','NOT_SUPPLIED','No proposed tools supplied.','toolContracts');
 if(m.targetPlatforms.some(p=>['chatgpt','codex'].includes(p)))add('plugin.manifest','PASS','OpenAI plugin manifest generated for structural review only. Full versioned schema validation requires a schema validator.','','local-generated');
 if(m.productType==='agent-skill'||m.components.includes('skill')){
  add('skill.frontmatter','NOT_VERIFIED','Generated skill frontmatter is checked structurally in the builder; references and actual runtime compatibility need independent validation.','skillInstructions');
  add('skill.source',m.skillInstructions.trim()||m.sourceStatus==='original-source-supplied'&&m.source.trim()?'NOT_VERIFIED':'NOT_SUPPLIED','Skill instructions must be checked against approved original source.','skillInstructions');
 }
 add('source.knowledge-parity','NOT_VERIFIED','Original knowledge files, source parity, license and privacy/retention requirements have not been independently audited.','source');
 if(m.targetPlatforms.includes('claude-code')||m.targetPlatforms.includes('opencode')||m.targetPlatforms.includes('powershell'))add('platform.adapters','NOT_VERIFIED','Platform-specific draft files are not proof of runnable runtime compatibility.','runtime');
 if(m.productType==='mcp-server-new'||m.productType==='hybrid-agent-mcp'||m.productType==='api-connector'||m.productType==='mcp-connection'){
  add('permissions.scopes',m.permissions.trim()?'NOT_VERIFIED':'NOT_SUPPLIED',m.permissions.trim()?'Operator-supplied scopes require independent verification.':'Provider permission scopes and consent not supplied.','permissions');
  add('permissions.tenancy',m.tenantScope.trim()?'NOT_VERIFIED':'NOT_SUPPLIED',m.tenantScope.trim()?'Tenant boundary description not independently verified.':'Tenant and account boundaries not supplied.','tenantScope');
  add('provider.contracts',m.providerDocs.trim()?'NOT_VERIFIED':'NOT_SUPPLIED',m.providerDocs.trim()?'Operator-provided API documentation requires verification.':'Official API contracts not supplied'+(m.sourceRequirements.length?': '+m.sourceRequirements.join('; '):'.'),'providerDocs');
 }
 if(m.id==='autonomous-finops'||/finops/i.test(m.name))add('finops.accounting-policy',m.businessRules.trim()?'NOT_VERIFIED':'NOT_SUPPLIED','Source coverage, timestamps, currencies and reconciliation/accounting policy not independently established.','businessRules');
 add('tests.runtime',m.testing.trim()?'NOT_VERIFIED':'NOT_TESTABLE',m.testing.trim()?'Operator supplied test notes, not independently executed here.':'No executable runtime or provider test evidence supplied.','testing');
 add('release.readiness','BLOCKED','Operational readiness blocked: no verified runtime, authentication, tool tests, or deployment evidence.');
 const blocked=checks.filter(c=>c.status==='BLOCKED'),missing=checks.filter(c=>c.status==='NOT_SUPPLIED'),warnings=checks.filter(c=>['NOT_VERIFIED','NOT_TESTABLE'].includes(c.status));
 return {schema:'flash-ui-capability-validation/v1',productType:m.productType,platforms:compatibilityFor(m),readiness:'concept-or-design-handoff',structure:'draft-generated-not-schema-verified',releaseReady:false,checkedAt:null,checks,summary:{pass:checks.filter(c=>c.status==='PASS').length,blocked:blocked.length,notSupplied:missing.length,unverified:warnings.length},artifactStates:plan.map(a=>({path:a.path,state:a.group,exportable:a.exportable}))};
}
export function exportBlockers(raw){const m=normalizeBuild(raw),v=evaluateBuild(m);return v.checks.filter(c=>c.status==='BLOCKED'&&['secrets.protection','product.identity'].includes(c.id));}
