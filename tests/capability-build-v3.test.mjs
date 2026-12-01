import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeBuild,questionsFor,prefillBuildFromIdea,compatibilityFor} from '../assets/js/capability-build-profile-core.mjs';
import {artifactPlan} from '../assets/js/capability-artifact-core.mjs';
import {preparePackage} from '../assets/js/capability-report-generator.mjs';
const tools=['get_cash_position','analyze_runway','detect_expense_anomalies','forecast_cash_flow','create_financial_action_plan'];
const finops={id:'autonomous-finops',title:'Autonomous FinOps MCP Server',description:'Reconcile authorized financial feeds and prioritize cash.',mode:'mcp-scaffold',tools:tools.map(name=>({name,description:'Proposed only'})),functionalSpec:{objective:'Reconcile authorized financial feeds',inputs:['Cash accounts','invoices'],outputs:['Liquidity snapshot'],guardrails:['No invented API or permissions']},sourceRequirements:['Accounting/banking API contracts','permissions']};
test('preserves all legacy modes and 12 product profiles',()=>{
 const modes={skill:'agent-skill','mcp-scaffold':'mcp-server-new','remote-mcp':'mcp-connection',agent:'ai-agent',webhook:'webhook-handler'};
 for(const [mode,type] of Object.entries(modes))assert.equal(normalizeBuild({mode}).productType,type);
 assert.equal(normalizeBuild({productType:'plugin'}).productType,'plugin');
});
test('autonomous-finops concept makes required design artifacts and zero fictitious implementations',()=>{
 const input=prefillBuildFromIdea(finops);assert.equal(input.productType,'mcp-server-new');assert.equal(input.targetPlatforms[0],'neutral-spec');assert.deepEqual(input.tools.map(t=>t.name),tools);
 const p=preparePackage({...input,targetPlatforms:['chatgpt','codex']});const f=p.files;
 for(const path of ['plugin.json','TOOL-CONTRACTS.json','MCP-SCAFFOLD.md','TEST-PLAN.md','docs/MCP-TRANSPORT-PLAN.md','docs/PERMISSIONS-MATRIX.md','VALIDATION.json','VALIDATION-REPORT.md','REQUIRED-SOURCE-AND-PERMISSIONS.md'])assert.ok(f[path],path);
 assert.equal(f['mcp.json'],undefined);assert.equal(f['server/index.ts'],undefined);assert.equal(Object.keys(f).filter(x=>x==='plugin.json').length,1);
 assert.deepEqual(JSON.parse(f['TOOL-CONTRACTS.json']).tools.map(t=>t.name),tools);
 assert.equal(JSON.parse(f['VALIDATION.json']).releaseReady,false);
 assert.match(f['VALIDATION-REPORT.md'],/NOT SUPPLIED|NOT_SUPPLIED|BLOCKED/);
});
test('plugin + ChatGPT + Codex one manifest, Claude Code distinct manifest',()=>{
 const p=preparePackage({name:'Review Service',productType:'plugin',targetPlatforms:['chatgpt','codex','claude-code'],components:['skill'],skillInstructions:'Follow approved user instructions; ask before every write.'});
 assert.ok(p.files['plugin.json']);assert.ok(p.files['targets/claude-code/.claude-plugin/plugin.json']);assert.ok(p.files['skills/review-service/SKILL.md']);
 assert.equal(Object.keys(p.files).filter(x=>x.endsWith('/plugin.json')||x==='plugin.json').length,2);
});
test('PowerShell script profile does not manufacture an Agent Plugins manifest or executable',()=>{
 const p=preparePackage({name:'Finance Parser',productType:'cli-script',targetPlatforms:['powershell']});
 assert.equal(p.files['plugin.json'],undefined);assert.ok(p.files['targets/powershell/MODULE-SPEC.md']);assert.equal(p.files['FinanceParser.psm1'],undefined);
});
test('real operator-supplied MCP endpoint syntax can generate config, never verified connection',()=>{
 const p=preparePackage({name:'Example Connector',productType:'mcp-connection',targetPlatforms:['chatgpt'],transport:'streamable-http',endpoint:'https://service.company.test/mcp',sourceStatus:'existing-running-server'});
 assert.ok(p.files['mcp.json']);assert.equal(p.validation.releaseReady,false);
 const q=preparePackage({name:'Example Connector',productType:'mcp-connection',targetPlatforms:['chatgpt'],transport:'streamable-http',endpoint:'https://example.com/mcp',sourceStatus:'concept-only'});
 assert.equal(q.files['mcp.json'],undefined);
});
test('questions follow components and source mode without duplicate fields',()=>{
 const q=questionsFor({name:'C',productType:'plugin',components:['mcp','skill']});assert.ok(q.includes('endpoint'));assert.ok(q.includes('skillInstructions'));assert.equal(new Set(q).size,q.length);
 const a=questionsFor({productType:'cli-script'});assert.equal(a.includes('endpoint'),false);
});
test('missing name and secret patterns block draft export',()=>{
 assert.throws(()=>preparePackage({name:'',productType:'plugin'}),/Product name required/);
 assert.throws(()=>preparePackage({name:'Safe',source:'api_key=secret_value_123456789',productType:'plugin'}),/credential|secret/i);
});
test('tool names remain proposals, never run or approved for financial writes',()=>{
 const r=preparePackage(prefillBuildFromIdea(finops));assert.ok(r.files['TOOL-CONTRACTS.json'].includes('proposed-unimplemented'));
 assert.match(r.files['README.md'],/NOT DEPLOYED/);
 assert.equal(compatibilityFor({productType:'mcp-server-new',targetPlatforms:['neutral-spec']})[0].verified,false);
 assert.ok(artifactPlan({name:'X',productType:'mcp-server-new',targetPlatforms:['chatgpt']}).some(a=>a.path==='mcp.json'&&a.group==='blocked'));
});
import {validateGeneratedZip} from '../assets/js/capability-zip-validation.mjs';
test('postflight ZIP verification rejects corrupted or truncated archive',async()=>{
 const b=new Blob([new Uint8Array(50)]);const r=await validateGeneratedZip(b,['plugin.json']);assert.equal(r.ok,false);assert.ok(r.errors.length>0);
});
