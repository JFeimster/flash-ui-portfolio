#!/usr/bin/env node
// Deterministic post-push/PR report; never equate GitHub CI with live Vercel verification.
import {execFileSync} from 'node:child_process';
import {appendFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {classify} from './release-risk.mjs';
const env=process.env;
const base=env.REPORT_BASE_SHA;
let files=null, risk=null, diffError=null;
try {
 if(!base || /^0+$/.test(base))throw new Error('Missing valid GitHub base SHA');
 files=execFileSync('git',['diff','--name-only',base+'...HEAD'],{encoding:'utf8'}).split(/\r?\n/).filter(Boolean);
 risk=classify(files);
} catch(e){diffError=String(e.message||e);}
const steps={policy:env.REPORT_POLICY_STATUS||'unknown',powershell:env.REPORT_PS_STATUS||'unknown',focused:env.REPORT_FOCUSED_STATUS||'unknown'};
const ciStatus=Object.values(steps).every(x=>x==='success')?'passed':'failed_or_incomplete';
const report={
 schemaVersion:1,repository:env.GITHUB_REPOSITORY||'JFeimster/flash-ui-portfolio',
 sha:env.REPORT_SHA||env.GITHUB_SHA||'unknown',
 event:env.REPORT_EVENT||env.GITHUB_EVENT_NAME||'unknown',
 runUrl:env.REPORT_RUN_URL||'',
 ci:{status:ciStatus,steps,risk:risk?.level||'unknown',browserSuite:risk?.browserSuite||'unknown'},
 changedFiles:files,affectedRoutes:files?.filter(f=>/^(?:sites\/|ideas\/|themes\/|generator\/|workbench\/|ecosystem\/|collections\/|copilot\/|assets\/|build\/|index\.html)/.test(f))||null,
 limitations:diffError,
 deployment:{status:'not verified by GitHub Actions',note:'Vercel deploys main independently; check exact SHA later.'},
 nextAction:ciStatus==='passed'?'Review affected routes in ChatGPT only when useful':'Inspect the failing Actions step. Prepare a focused, authorized repair.'
};
mkdirSync('artifacts',{recursive:true});
writeFileSync('artifacts/flash-ui-beta-release-report.json',JSON.stringify(report,null,2)+'\n');
const lines=[
 '## Flash UI beta release evidence',
 '| Field | Result |','|---|---|',
 '| Commit | '+report.sha+' |',
 '| Event | '+report.event+' |',
 '| CI status | '+ciStatus+' |',
 '| Risk | '+report.ci.risk+' |',
 '| Browser suite | '+report.ci.browserSuite+' (not automatically run) |',
 '| Vercel | Not inspected; deploys independently |',
 '',
 'Download artifact flash-ui-beta-release-report for JSON evidence.',
 'Next action: '+report.nextAction
].join('\n')+'\n';
if(env.GITHUB_STEP_SUMMARY)appendFileSync(env.GITHUB_STEP_SUMMARY,lines);
console.log(lines);
