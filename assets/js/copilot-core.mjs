/** Offline creation rules. All suggestions are derived from supplied records and inputs. */
const clean = value => String(value ?? '').trim();
const words = value => new Set(clean(value).toLowerCase().match(/[a-z0-9]+/g) || []);
const overlap = (a,b) => [...words(a)].filter(word => words(b).has(word)).length;
const unique = values => [...new Set(values.map(clean).filter(Boolean))];
const noun = value => clean(value) || 'the project';

export function createCopilotRuntime({suggest, revise, generate} = {}) {
  return Object.freeze({
    provider: suggest || revise || generate ? 'configured-provider' : 'offline-rules',
    async suggest(context) { return suggest ? suggest(context) : offlineSuggestions(context); },
    async revise(context) { return revise ? revise(context) : optimizePrompt(context.prompt, context); },
    async generate(context) { return generate ? generate(context) : composePrompt(context); }
  });
}

export function missingRequirements(brief) {
  return [['projectName','Project name'],['audience','Audience'],['problem','Problem to solve'],['cta','Primary action'],['features','Core features']]
    .filter(([key]) => !clean(brief[key])).map(([,label]) => label);
}

export function recommendThemes(brief, themes, limit=3) {
  const text = [brief.idea,brief.projectName,brief.audience,brief.problem,brief.designDirection].join(' ');
  return (themes || []).map(theme => {
    const terms = unique([...(theme.keywords || []), theme.name, theme.concept]);
    const matches = terms.filter(term => overlap(term,text) > 0);
    return {id:theme.id,name:theme.name,score:matches.length,reason:matches.length ? `Shared brief terms: ${matches.slice(0,3).join(', ')}` : 'General design option; no matching terms recorded'};
  }).sort((a,b)=>b.score-a.score || a.name.localeCompare(b.name)).slice(0,limit);
}

export function recommendAssets(brief, catalog, graph, packages, limit=5) {
  const text = [brief.idea,brief.projectName,brief.problem,brief.audience,brief.features].join(' ');
  const packageEntries = packages?.entries || {};
  const items = (graph?.nodes || []).filter(node => ['site','template','tool','idea'].includes(node.type)).map(node => {
    const matches = unique([node.name,node.category,node.summary].flatMap(part => [...words(part)].filter(term => term.length > 3 && words(text).has(term))));
    const route = node.url?.startsWith('/') ? node.url : '';
    const pkg = packageEntries[route];
    return {id:node.id,name:node.name,type:node.type,url:node.url,score:matches.length,reason:matches.length ? `Shared terms: ${matches.slice(0,4).join(', ')}` : 'No textual match',packageRoute:pkg ? route : null,componentEvidence:pkg ? (pkg.files || []).filter(f => /component|\.css$|\.js$/i.test(f.name)).slice(0,3).map(f=>f.name) : []};
  }).filter(item=>item.score>0);
  const known = new Set(items.map(i=>i.name.toLowerCase()));
  for (const [id,copy] of Object.entries(catalog?.projects || {})) if (!known.has(id.toLowerCase())) {
    const matches = [...words([id,copy.title,copy.description,copy.catalog?.capabilities].join(' '))].filter(term=>term.length>3 && words(text).has(term));
    if(matches.length)items.push({id,name:copy.title||id,type:'catalog',url:`/sites/${id}/`,score:matches.length,reason:`Shared terms: ${matches.slice(0,4).join(', ')}`,packageRoute:null,componentEvidence:[]});
  }
  return items.sort((a,b)=>b.score-a.score || a.name.localeCompare(b.name)).slice(0,limit);
}

export function recommendIntegrations(brief, integrations) {
  const text=[brief.idea,brief.problem,brief.features,brief.productType].join(' ').toLowerCase();
  const candidates=[],rows=Array.isArray(integrations)?integrations:(integrations?.integrations||integrations?.entries||[]);
  const rules=[
    {pattern:/dashboard|portal|account|document vault/,ids:['clerk','supabase'],reason:'The brief describes accounts, a dashboard, or retained records; identity and persistence are optional planning needs.'},
    {pattern:/directory|marketplace|catalog|search|filter/,ids:['algolia'],reason:'The brief describes searchable listings; a search service is optional if local filtering no longer fits.'},
    {pattern:/\bai\b|agent|model|scanner/,ids:['openai-api'],reason:'The brief mentions model-oriented behavior; the current offline/rule-based flow remains available.'},
    {pattern:/form|lead|contact|newsletter/,ids:['resend'],reason:'The brief mentions messaging or lead capture; delivery requires separate setup and consent.'},
    {pattern:/payment|checkout|billing|subscription/,ids:['stripe'],reason:'The brief mentions a payment flow; provider setup and authorization are unverified.'}
  ];
  for(const rule of rules)if(rule.pattern.test(text))for(const id of rule.ids){const entry=rows.find(item=>item.id===id);if(entry&&!candidates.some(item=>item.id===id))candidates.push({id,name:entry.name||entry.label||id,reason:rule.reason,status:'planning suggestion; setup and authorization required'});}
  for(const entry of rows) {
    const label=entry.name || entry.label || entry.id;
    const tokens=words([label,entry.description,entry.category].join(' '));
    const matches=[...tokens].filter(word=>word.length>3 && words(text).has(word));
    if(matches.length&&!candidates.some(item=>item.id===(entry.id||label)))candidates.push({id:entry.id||label,name:label,reason:`Shared terms: ${matches.slice(0,3).join(', ')}`,status:'candidate; setup unverified'});
  }
  if(!candidates.length&&/calculator|estimator|simulator/.test(text))return [{id:'local-demo',name:'Keep the calculation local',reason:'A deterministic calculator can work without a provider connection; add persistence or payment only when a defined requirement calls for it.',status:'no external integration required for the current scope'}];
  return candidates.slice(0,5);
}

export function offlineSuggestions({brief={},ideas=[],themes=[],catalog={},graph={},packages={},integrations={}}={}) {
  const source=ideas.find(item=>item.id===brief.ideaId);
  const topic=noun(brief.projectName || brief.idea || source?.name);
  const audience=unique([brief.audience,source?.factory?.brief?.audience,source?.visitor_psychology,`People trying to ${clean(brief.problem) || `use ${topic}`}`,`Teams evaluating ${topic}`]);
  const cta=unique([brief.cta,source?.factory?.brief?.primary_action,source?.primary_cta,`Try ${topic}`,`Explore ${topic}`,`Get a plan for ${topic}`]);
  const hooks=unique([brief.hook,`Make ${topic} easier to understand.`,`A clearer way to ${clean(brief.problem) || `explore ${topic}`}.`,`From question to next step with ${topic}.`]);
  const profile=source?.factory?.architecture_profile || source?.factory?.archetype || 'site';
  const features=unique([brief.features,...(profile==='generator'?['Guided inputs','Generated result','Copy and reset']:profile==='directory'?['Search and filters','Detail pages','Empty states']:['Clear navigation','Responsive layout','Accessible primary action'])]);
  return {kind:'rule-based',provider:'offline-rules',sourceIdea:source?.id||null,alternatives:{audience:audience.slice(0,4),cta:cta.slice(0,4),hook:hooks.slice(0,4),features:features.slice(0,6)},missing:missingRequirements(brief),themes:recommendThemes(brief,themes),assets:recommendAssets(brief,catalog,graph,packages),integrations:recommendIntegrations(brief,integrations)};
}

export function composePrompt({brief={},suggestions={}}={}) {
  const missing=missingRequirements(brief);
  const lines=[`# Build ${noun(brief.projectName || brief.idea)}`,'',`Idea: ${clean(brief.idea) || '[define idea]'}`,`Audience: ${clean(brief.audience) || '[confirm audience]'}`,`Problem: ${clean(brief.problem) || '[define problem]'}`,`Hook: ${clean(brief.hook) || '[choose hook]'}`,`Primary action: ${clean(brief.cta) || '[choose CTA]'}`,`Core features: ${clean(brief.features) || '[define features]'}`,`Design direction: ${clean(brief.designDirection) || '[choose design direction]'}`,`Theme ID: ${clean(brief.themeId) || '[choose canonical theme ID]'}`,`Integration needs: ${clean(brief.integrations) || 'Local demo only; no live service configured'}`,'', '## Build requirements','- Use accessible semantic HTML, keyboard controls, responsive layouts, and reduced motion support.','- Include actual empty, validation, success, and failure states where relevant.','- Preserve original source assets and verify all local dependencies.','- Keep external integrations in demo mode until configured and authorized.',`- Reuse candidates: ${(suggestions.assets||[]).map(item=>`${item.name} (${item.reason})`).join('; ') || 'none evidenced'}.`,`- Open decisions: ${missing.join('; ') || 'none in the required fields'}.`];
  return lines.join('\n');
}

export function optimizePrompt(prompt,{brief={},theme=null,replaceStyle=false}={}) {
  const source=clean(prompt);
  if(!source)return composePrompt({brief});
  let revised=source;
  if(theme&&replaceStyle){const instruction=`Visual style: ${theme.name} (${theme.id}) — ${theme.concept} Palette: ${Object.entries(theme.palette||{}).map(([key,value])=>`${key} ${value}`).join(', ')}. Layout: ${(theme.layout?.principles||[]).join('; ')}. Preserve accessible hierarchy and clear controls.`;const styleLine=/^(?:visual style|design direction|theme)\s*:.*$/gim;if(styleLine.test(revised))revised=revised.replace(styleLine,instruction);else revised+=`\n\n${instruction}`;}
  const extras=[];
  if(!/accessib|keyboard/i.test(revised))extras.push('Check semantic controls, labels, keyboard use, and focus visibility.');
  if(!/responsive|mobile/i.test(revised))extras.push('Check narrow mobile and desktop layouts.');
  if(!/error|empty state/i.test(revised))extras.push('Include validation, empty, and error states where relevant.');
  if(!/verif|test/i.test(revised))extras.push('Report actual tests and unresolved limitations.');
  if(!/do not fabricate|do not invent|supported by supplied source/i.test(revised))extras.push('Keep claims supported by supplied source material; label fictional demo records and do not invent ratings, testimonials, eligibility, partnerships, or results.');
  return extras.length ? `${revised}\n\n## Suggested quality checks\n${extras.map(x=>'- '+x).join('\n')}` : revised;
}

export function alternativeDesignDirections(themes,selectedId,brief={}){
 const selected=themes.find(theme=>theme.id===selectedId);const words=new Set([brief.idea,brief.audience,brief.problem,brief.features].join(' ').toLowerCase().match(/[a-z0-9]{3,}/g)||[]);
 return themes.filter(theme=>theme.id!==selectedId).map(theme=>{const shared=[...(theme.keywords||[]),...(theme.bestFor||[])].flatMap(value=>String(value).toLowerCase().match(/[a-z0-9]{3,}/g)||[]).filter(word=>words.has(word));return{theme,reason:shared.length?`Brief overlap: ${[...new Set(shared)].slice(0,4).join(', ')}`:selected?`Alternative to ${selected.name}: ${theme.concept}`:`Canonical direction: ${theme.concept}`,evidence:'Rule-based comparison of canonical theme text; inferred, not a verified association'};}).sort((a,b)=>Number(b.reason.startsWith('Brief overlap'))-Number(a.reason.startsWith('Brief overlap'))||a.theme.name.localeCompare(b.theme.name)).slice(0,4);
}

export function expandRequirements(prompt,{brief={}}={}){
 const source=clean(prompt);const requirements=[['Audience',brief.audience],['Problem',brief.problem],['Primary user action',brief.cta],['Core features',brief.features],['Integration boundaries',brief.integrations||'Local demo only; no connected services are configured']].filter(([,value])=>clean(value));
 return `${source||composePrompt({brief})}\n\n## Expanded requirements to review\n${requirements.map(([label,value])=>`- ${label}: ${value}`).join('\n')||'- Clarify audience, core task, success state, and out-of-scope behavior before build.'}\n- Add empty, validation, loading, success, and error states where the flow needs them.\n- Keep external actions disabled until the provider, authorization, and setup are verified.`;
}

export function simplifyToMvp(prompt,{brief={}}={}){
 const source=clean(prompt)||composePrompt({brief});
 return `${source}\n\n## MVP scope proposal — review before applying\n- Deliver one primary user journey and one clearly labeled local/demo data path.\n- Keep only the smallest feature set needed for the primary action; defer secondary dashboards, automation, accounts, billing, and live integrations unless essential and verified.\n- Use accessible responsive pages, clear validation, and honest empty/error states.\n- List deferred work explicitly; do not claim production integrations or outcomes.`;
}

export function exportBrief(brief,prompt,history=[]) { return {schemaVersion:'flash-ui-copilot-brief/v1',source:'offline-rule-based',brief:{...brief},prompt:clean(prompt),history:history.map(({id,at,label,prompt})=>({id,at,label,prompt}))}; }
export function importBrief(value) {
  if(!value || value.schemaVersion!=='flash-ui-copilot-brief/v1' || !value.brief || typeof value.brief!=='object' || Array.isArray(value.brief) || typeof value.prompt!=='string')throw Error('Unsupported Copilot brief');
  const fields=['ideaId','idea','projectName','audience','problem','hook','cta','features','designDirection','themeId','integrations'];
  return {brief:Object.fromEntries(fields.map(key=>[key,clean(value.brief[key])])),prompt:value.prompt,history:Array.isArray(value.history)?value.history.filter(v=>v && typeof v.prompt==='string').slice(-50):[]};
}
