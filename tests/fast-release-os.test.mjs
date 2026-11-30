import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {classify} from '../scripts/release-risk.mjs';
import {classifyRequiredChecks,requiredNamesFromPolicy,hasUnresolvedRequiredPolicy} from '../scripts/required-checks.mjs';

test('low risk docs do not trigger GitHub Actions or browser installations',()=>{
 const r=classify(['README.md','docs/example.md']);
 assert.equal(r.level,'low');assert.equal(r.requiresAction,false);assert.equal(r.browserSuite,'none');
});
test('ordinary isolated UI work stays local-first',()=>{
 const r=classify(['assets/css/ideas.css','ideas/index.html']);
 assert.equal(r.level,'normal');assert.equal(r.requiresAction,false);
});
test('existing PR 141 Copilot API modifications are critical even without workflow edits',()=>{
 const r=classify(['api/copilot.mjs','assets/js/copilot-api-core.mjs','assets/js/copilot.mjs','tests/copilot-api.test.mjs']);
 assert.equal(r.level,'critical');assert.equal(r.requiresAction,true);assert.equal(r.browserSuite,'none');
});
test('source assets and distribution packaging are not docs-only changes',()=>{
 assert.equal(classify(['sites/new-asset/index.html']).level,'high');
 assert.equal(classify(['data/asset-packages.json']).level,'high');
 assert.equal(classify(['assets/js/distribution-workspace.mjs']).browserSuite,'distribution');
});
test('deployment, import, lead capture, workflow and release policy changes require the critical gate',()=>{
 for(const f of ['vercel.json','scripts/import-asset.mjs','data/site-registry.json','assets/js/lead-capture-core.mjs','.github/workflows/site-generator-smoke.yml','scripts/codex-ship.ps1']){
  const risk=classify([f]);assert.equal(risk.level,'critical',f);assert.equal(risk.requiresAction,true,f);
 }
});
test('risk classifier returns stable original file identity without mutating its input',()=>{
 const files=['README.md','api/copilot.mjs'];
 const before=[...files];
 assert.deepEqual(classify(files).files,before);
 assert.deepEqual(files,before);
});

test('shared navigation and catalog renderer are critical release surfaces',()=>{
 for(const file of ['assets/js/portfolio-nav.mjs','assets/css/portfolio-nav.css','assets/js/app.js']){
  const r=classify([file]);assert.equal(r.level,'critical',file);assert.equal(r.requiresAction,true,file);
 }
 assert.equal(classify(['assets/js/portfolio-nav.mjs']).browserSuite,'portfolio');
});

test('no required checks is accepted only with positively verified empty repository policy',()=>{
 assert.equal(classifyRequiredChecks({policy:{verified:true,required:[]},checks:[]}).state,'none-configured');
 assert.equal(classifyRequiredChecks({policy:{verified:false,required:[]},checks:[]}).state,'unavailable');
});
test('required checks distinguish pending, failed, unavailable, and successful states',()=>{
 const policy={verified:true,required:['lint','test']};
 assert.equal(classifyRequiredChecks({policy,checks:[{name:'lint',state:'SUCCESS'}]}).state,'pending');
 assert.equal(classifyRequiredChecks({policy,checks:[{name:'lint',state:'SUCCESS'},{name:'test',state:'FAILURE'}]}).state,'failed');
 assert.equal(classifyRequiredChecks({policy,checks:null}).state,'unavailable');
 assert.equal(classifyRequiredChecks({policy,checks:[],unavailable:true}).state,'unavailable');
 assert.equal(classifyRequiredChecks({policy,checks:[{name:'lint',state:'SUCCESS'},{name:'test',state:'NEUTRAL'}]}).state,'completed');
});
test('effective rules and classic branch protection both contribute required contexts',()=>{
 assert.deepEqual(requiredNamesFromPolicy({classic:{required_status_checks:{contexts:['ci'],checks:[{context:'api-check'}]}},rules:[{type:'required_status_checks',parameters:{required_status_checks:[{context:'gate'}]}}]}),['api-check','ci','gate']);
 assert.equal(hasUnresolvedRequiredPolicy([{type:'workflows'}]),true);
 assert.equal(hasUnresolvedRequiredPolicy([{type:'pull_request'}]),false);
});
test('beta ship script never polls CI or merges high risk, and stages exact paths',()=>{
 const script=fs.readFileSync(new URL('../scripts/codex-ship.ps1',import.meta.url),'utf8');
 assert.doesNotMatch(script,/gh run watch|gh pr checks|Start-Sleep|while \(-not \$run\)/);
 assert.doesNotMatch(script,/gh pr merge|git add -A\s*[\r\n]/);
 assert.match(script,/\$RunLocalTests/);
 assert.match(script,/Invoke-Checked 'git' \(@\('add','-A','--'\) \+ \$Paths\)/);
 assert.match(script,/HEAD:main/);
 assert.match(script,/gh pr create/);
 assert.match(script,/HANDOFF/);
});
test('risk routing preserves direct-main for isolated UI and PRs for sensitive code',()=>{
 assert.equal(classify(['ideas/index.html']).level,'normal');
 assert.equal(classify(['docs/example.md']).level,'low');
 for(const file of ['sites/new-site/index.html','api/copilot.mjs','assets/js/lead-capture-core.mjs','vercel.json','scripts/codex-ship.ps1','AGENTS.md','scripts/unknown-service.mjs']){
  assert.ok(['high','critical'].includes(classify([file]).level),file);
 }
 assert.equal(classify(['data/site-registry.json']).level,'critical');
});
test('GitHub Actions produces post-push and PR evidence without browser installs',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/beta-release-evidence.yml',import.meta.url),'utf8');
 assert.match(workflow,/push:\s*\n\s*branches:\s*\[main\]/);
 assert.match(workflow,/pull_request:/);
 assert.match(workflow,/scripts\/codex-check.mjs/);
 assert.match(workflow,/actions\/upload-artifact@v4/);
 assert.doesNotMatch(workflow,/playwright install|install.*chromium/i);
});


test('ship handoff verifies the actual merged candidate and separates local sync from publication',()=>{
 const script=fs.readFileSync(new URL('../scripts/codex-ship.ps1',import.meta.url),'utf8');
 assert.match(script,/gh pr merge \$prUrl --squash --match-head-commit \$candidateSha/);
 assert.doesNotMatch(script,/gh pr merge[^\r\n]*--delete-branch/);
 assert.match(script,/Get-ConfirmedMergeSha -PrUrl \$prUrl -ExpectedHead \$candidateSha/);
 assert.match(script,/branch refs\/heads\/main/);
 assert.match(script,/git merge --ff-only refs\/remotes\/origin\/main/);
 assert.match(script,/Local synchronization:/);
 assert.match(script,/Remote publication: confirmed/);
});

const pwshProbe=spawnSync('pwsh',['-NoProfile','-NonInteractive','-Command','$PSVersionTable.PSVersion.Major'],{encoding:'utf8'});
test('PowerShell post-merge routines handle confirmed publication and other worktrees without mutating a real repository',{skip:pwshProbe.error?.code==='ENOENT'?'PowerShell is not installed in this runtime':false},()=>{
 const fixture=fileURLToPath(new URL('./fast-release-post-merge.ps1',import.meta.url));
 const shipPath=fileURLToPath(new URL('../scripts/codex-ship.ps1',import.meta.url));
 const result=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File',fixture,'-ShipPath',shipPath],{encoding:'utf8'});
 assert.equal(result.status,0,(result.stdout||'')+'\n'+(result.stderr||''));
 assert.match(result.stdout,/POST-MERGE REGRESSION PASSED/);
});
