import {evaluateBuild,exportBlockers} from './capability-validation-core.mjs';
import {generateDraftFiles} from './capability-artifact-core.mjs';
import {normalizeBuild} from './capability-build-profile-core.mjs';
const clean=x=>String(x||'').replace(/\|/g,'/').replace(/\r?\n/g,'; ');
export function renderValidationReport(v){
 return '# Validation report\n\n**Operational readiness: NOT VERIFIED / NOT DEPLOYED**\n\nProduct type: `'+v.productType+'`\n\n## Results\n\n| Check | Status | Finding | Remediation field |\n|---|---|---|---|\n'+v.checks.map(c=>'| `'+c.id+'` | '+c.status+' | '+clean(c.message)+' | '+(c.fixField||'—')+' |').join('\n')+'\n\n## Scope\n\nPASS means a deterministic local check passed, **not** that a remote provider, runtime, skill or plugin was independently certified. No external tests, account connections, installations, publishing or financial writes occurred.\n';
}
export function renderMissingSource(v){const gap=v.checks.filter(x=>['NOT_SUPPLIED','NOT_VERIFIED','BLOCKED'].includes(x.status)&&x.id!=='release.readiness');return '# Required source and permissions\n\nThis checklist is generated deterministically from missing evidence, **not** evidence that anything has been supplied.\n\n'+(gap.length?gap.map(c=>'- **'+c.id+'**: '+c.message+(c.fixField?' (Builder field: `'+c.fixField+'`)':'')).join('\n'):'No unfulfilled checks identified by local rules; remote verification remains necessary.')+'\n\nDo not paste API keys or private financial data in browser fields.\n';}
export function preparePackage(input){
 const m=normalizeBuild(input),fatal=exportBlockers(m);
 if(fatal.length)throw Error(fatal.map(x=>x.message).join(' '));
 const validation=evaluateBuild(m);
 const result=generateDraftFiles(m,{validation,report:renderValidationReport(validation),requiredSource:renderMissingSource(validation)});
 const unsafe=Object.entries(result.files).some(([p,s])=>p.includes('..')||p.startsWith('/')||!/^[\x09\x0a\x0d\x20-\x7e\u0080-\uffff]*$/.test(s));
 if(unsafe)throw Error('Generated archive contains an unsafe path or invalid text.');
 return {...result,validation};
}
