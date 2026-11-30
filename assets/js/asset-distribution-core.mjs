import {generateImplementationPrompt,validatePackageFiles} from './product-factory-core.mjs';
// Distribution is a portable handoff, not an activated campaign or live referral program.
export const WIDGETS = Object.freeze({
 loan:{title:'Business Loan True Cost',route:'/tools/business-loan-true-cost/',purpose:'Compare payment, fees and estimated financing cost.'},
 runway:{title:'Cash Runway Calculator',route:'/tools/cash-runway/',purpose:'Model cash burn and operating runway.'},
 workingCapital:{title:'Working Capital Gap',route:'/tools/working-capital-gap/',purpose:'Estimate a short-term cash gap and buffer.'}
});
export const KIT_TYPES=['website-embed','standalone-tool','lead-magnet','affiliate-distribution'];
export const WIDGET_FILES=['business-calculator-config.mjs','business-calculators-core.mjs','extra-financial-calculators-core.mjs','lead-capture-core.mjs','distribution-widget.mjs'];
export const escapeMarkup=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function destinationUrl(value){
 const raw=String(value||'').trim();let url;try{url=new URL(raw)}catch{throw Error('Enter an absolute HTTPS destination URL.')}
 if(url.protocol!=='https:'||url.username||url.password)throw Error('Only HTTPS destinations without credentials are supported.');
 if(/(?:localhost|\.local)$|^(?:127\.|10\.|192\.168\.|0\.)|^\[/.test(url.hostname))throw Error('Use a public destination, not a local address.');
 if(/[\u0000-\u001f]/.test(raw)||raw.length>4000)throw Error('Invalid destination URL.');
 for(const [key,val] of url.searchParams)if(/email|phone|password|secret|token|address|ssn|contact|first.?name|last.?name/i.test(key)||/@|\b\d{3}-\d{2}-\d{4}\b/.test(val))throw Error('Remove personal information or secrets from the destination URL.');
 if(/@|(?:token|secret|password)=/i.test(decodeURIComponent(url.hash)))throw Error('Remove sensitive information from the URL fragment.');
 return url;
}
export function attributionUrl(destination,config={}){
 const url=destinationUrl(destination);
 const fields={campaign:'campaign_id',partner:'partner_id',source:'utm_source',medium:'utm_medium',campaignName:'utm_campaign',content:'utm_content',term:'utm_term'};
 if(config.affiliate){const param=String(config.affiliateParameter||'ref');if(!/^[a-z][a-z0-9_]{0,39}$/i.test(param)||/email|phone|token|secret|password|name|address/i.test(param))throw Error('Use a non-sensitive affiliate parameter name.');fields.affiliate=param;}
 for(const [field,key] of Object.entries(fields)){const value=clean(config[field]);if(!value)continue;if(value.length>120||!/^[-\p{L}\p{N} _./]+$/u.test(value))throw Error('Campaign identifiers must be short labels, without personal information or secrets.');url.searchParams.set(key,value);}
 return url.href;
}
export function normalizeDistribution(raw={}){
 const keys=['asset','buildId','widget','title','brand','heading','copy','ctaLabel','cta','secondaryCta','logo','disclosure','disclosureVersion','captureMode','audience','value','leadType','leadDestination','model','channels','requirements','integrations','launch','brief','campaign','partner','affiliate','affiliateParameter','source','medium','campaignName','content','term'];
 const result={version:1};for(const key of keys)result[key]=String(raw[key]??'').trim().slice(0,key==='brief'?30000:2000);
 if(Object.values(result).some(v=>typeof v==='string'&&/(?:^|\s)[a-z]:[\\/]|^\\\\|\/(?:Users|home)\//i.test(v)))throw Error('Remove local filesystem paths from the distribution configuration.');
 result.widget=WIDGETS[result.widget]?result.widget:'';
 result.color=/^#[a-f\d]{6}$/i.test(raw.color)?raw.color:'#b6ed63';result.appearance=raw.appearance==='light'?'light':'dark';result.density=raw.density==='compact'?'compact':'comfortable';result.width=Math.min(1200,Math.max(320,Number(raw.width)||760));
 result.captureMode=raw.captureMode==='local-demo'?'local-demo':'not-connected';result.disclosureVersion=clean(raw.disclosureVersion)||'v1';
 if(result.captureMode==='local-demo'&&!result.disclosure)throw Error('Add a disclosure before enabling local consent testing.');
 if(result.captureMode==='local-demo'&&!/^[a-z0-9][a-z0-9_.:/-]{0,119}$/i.test(result.disclosureVersion))throw Error('Use a valid disclosure version identifier.');
 return result;
}
export function widgetDocument(config,{inlineConfig=true}={}){
 const c=normalizeDistribution(config);if(!WIDGETS[c.widget])throw Error('Choose a supported calculator.');
 if(c.cta)c.cta=attributionUrl(c.cta,c);if(c.logo)c.logo=destinationUrl(c.logo).href;
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeMarkup(c.title||WIDGETS[c.widget].title)}</title><link rel="stylesheet" href="widget.css"></head><body><main id="widget"></main>${inlineConfig?`<script type="application/json" id="widget-config">${JSON.stringify(c).replace(/</g,'\\u003c')}</script>`:''}<script type="module" src="distribution-widget.mjs"></script></body></html>`;
}
export function hostedWidget(config,origin){const c=normalizeDistribution(config);if(!c.widget)throw Error('Only the supported calculators have hosted widget previews.');if(c.cta)c.cta=attributionUrl(c.cta,c);if(c.logo)c.logo=destinationUrl(c.logo).href;const url=new URL('/embed/calculator/',origin);const publicConfig=Object.fromEntries(['asset','widget','title','brand','heading','copy','ctaLabel','cta','logo','disclosure','disclosureVersion','captureMode','campaign','partner','source','medium','campaignName','content','term','color','appearance','density','width'].map(key=>[key,c[key]]));url.searchParams.set('config',JSON.stringify(publicConfig));if(url.href.length>12000)throw Error('Shorten widget copy or destination before creating the hosted link.');return url.href;}
export function embedCode(config,origin){if((config.partner||config.affiliate)&&!clean(config.disclosure))throw Error('Add a referral disclosure before generating an affiliate embed.');const url=hostedWidget(config,origin);return `<iframe title="${escapeMarkup(config.title||WIDGETS[config.widget].title)}" src="${escapeMarkup(url)}" loading="lazy" style="width:100%;max-width:${normalizeDistribution(config).width}px;height:900px;border:0" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe>\n<a href="${escapeMarkup(url)}" target="_blank" rel="noopener noreferrer">Open calculator in a new tab</a>`;}
export function commercializationBrief(config,entry={}){
 const c=normalizeDistribution(config);
 return `# Distribution and commercialization plan\n\nRule-based suggestions, editable by the operator. No demand, revenue, customers or conversion performance is verified.\n\nProduct: ${c.title||entry.title||'Selected product'}\nAudience: ${c.audience||'Define target customer'}\nProposed model: ${c.model||'Free lead magnet'}\nChannels: ${c.channels||'Website embed, partner handoff'}\nPrimary conversion action: ${c.ctaLabel||'Define CTA'}\nValue proposition: ${c.value||c.copy||entry.description||'Define customer outcome'}\n\n## Lead magnet\nFormat: ${c.leadType||'Interactive calculator'}\nCapture: ${c.leadDestination||'UNCONFIGURED — no lead capture included'}\nSecondary CTA: ${c.secondaryCta||'Not configured'}\n\n## CTA and follow-up draft\n${c.ctaLabel||'Explore your options'} — ${c.value||'Review your result and choose your next step.'}\nFollow-up draft: Thank you for exploring ${c.title||entry.title||'this tool'}. Review your assumptions and contact ${c.brand||'the operator'} if you want help. Send only through your authorized, consent-based process.\n\n## Checklist / resource guide\n- Gather the inputs shown in the selected tool.\n- Review assumptions and compare alternative scenarios.\n- Use the result as an estimate, not approval or advice.\n- Review the disclosure and choose whether to visit the external destination.\n\n## Integrations and launch dependencies\n${c.integrations||'No integrations verified.'}\n${c.requirements||'Verify source rights, disclosures, responsive layout, destination and iframe headers.'}\n${c.launch||'Configure external capture, consent and measurement before launch.'}\n\n## Measurement plan\nGenerated parameters only. External tracking: unverified. Recorded conversions: none available. Verify destination parameter handling, consent and a test conversion before reporting results.\n\n## Disclosure\n${c.disclosure||'Add an approved disclosure before distribution.'}\n\n${generateImplementationPrompt({name:c.title||entry.title,purpose:c.value||entry.description,audience:c.audience,functionality:c.requirements,layout:'Responsive branded tool and explicit external CTA',framework:'Static HTML',integrations:[]})}`;
}
export async function distributionPackage(config,type,{origin,loadText,entry={}}){
 const c=normalizeDistribution(config);if(!KIT_TYPES.includes(type))throw Error('Unknown distribution kit.');
 if(!c.disclosure)throw Error('Add a disclosure before exporting.');
 if(c.cta)attributionUrl(c.cta,c);if(c.leadDestination)destinationUrl(c.leadDestination);
 if(type==='affiliate-distribution'&&(!c.cta||!(c.partner||c.affiliate)))throw Error('Configure a CTA and your actual partner or affiliate identifier.');
 if(type==='lead-magnet'&&!c.leadDestination)throw Error('Configure the external lead-capture destination.');
 if(['website-embed','standalone-tool'].includes(type)&&!c.widget)throw Error('This asset is reference-only for distribution; select a supported calculator for runnable exports.');
 const files=[{name:'campaign.json',bytes:JSON.stringify(c,null,2)},{name:'COMMERCIALIZATION.md',bytes:c.brief||commercializationBrief(c,entry)},{name:'DISCLOSURE.txt',bytes:c.disclosure}];
 const hosted=c.widget?hostedWidget(c,origin):entry.previewPath||c.asset;
 if(type==='lead-magnet')files.push({name:'LEAD-MAGNET.md',bytes:`# ${c.title||entry.title}\n\nFormat: ${c.leadType||'Interactive calculator'}\nAudience: ${c.audience||'Define audience'}\nValue: ${c.value||c.copy||'Define value proposition'}\nPrimary CTA: ${c.ctaLabel}\nExternal capture: ${c.leadDestination}\nSecondary CTA: ${c.secondaryCta||'Not configured'}\n\nNo capture form or CRM is included. Assessment and comparison formats are implementation specifications unless the referenced tool implements them.\n\n${c.brief||commercializationBrief(c,entry)}`});
 if(c.widget){files.push({name:'embed.html',bytes:embedCode(c,origin)});}
 if(c.cta)files.push({name:'attribution.json',bytes:JSON.stringify({url:attributionUrl(c.cta,c),status:'generated-parameters-only',externalTracking:'unverified',conversions:null},null,2)});
 if(type==='standalone-tool'){
  files.push({name:'index.html',bytes:widgetDocument(c)});
  for(const name of WIDGET_FILES)files.push({name,bytes:await loadText('/assets/js/'+name)});
  files.push({name:'widget.css',bytes:await loadText('/assets/css/distribution-widget.css')},{name:'vercel.json',bytes:JSON.stringify({cleanUrls:true})});
 }
 files.push({name:'README.md',bytes:`# ${type}\n\nProduct reference: ${hosted}\nStatus: ${c.widget?'Runnable local calculator; external services unconfigured.':'Reference / specification only; no runnable source included.'}\n\n## Capture and attribution\nCapture mode: ${c.captureMode}. Destination integration: ${c.captureMode==='local-demo'?'browser-local-demo-v1 (local fixture only; no network delivery)':'not connected'}. Consent is required for local demonstration submissions. Generated parameters do not record conversions.\n\n## Wix\nAdd an HTML Embed element, paste embed.html when supplied, set width to 100% and height to 900px. Check mobile sizing and scrolling. Place the disclosure beside the CTA. If embedding is blocked, use the supplied external link.\n\n## Vercel\nFor a standalone tool, index.html is the entry point. Serve the extracted folder using python -m http.server 4173. Import the folder into your own static Vercel project with no build command. No environment variables or credentials are needed. Other kits contain handoff documents, not deployable source. Verify calculations, CTA, mobile layout and frame policy after deployment.\n\n## Dependencies and rights\nThe three calculator adapters reuse portfolio-authored local ES modules; no third-party library or imported prototype is included. Owner-directed reuse for this portfolio; no blanket license for other assets is implied. Branding/logo rights are the operator's responsibility. HTTPS is required for external destinations.\n\n## Measurement\nNo tracking service, payment, CRM or affiliate commission integration is connected. Generated parameters alone do not record conversions.\n\n## Verification checklist\nCheck all manifest hashes, local module loading, input validation, keyboard and mobile operation, disclosure visibility, external destination and representative iframe behavior.\n`});
 validatePackageFiles(files);
 const manifest={schema:'flash-ui-distribution-package/v1',type,entryPoint:type==='standalone-tool'?'index.html':null,readiness:type==='standalone-tool'?'runnable-static':'distribution-handoff',source:c.widget?WIDGETS[c.widget].route:c.asset,dependencies:c.widget?['Modern browser with ES modules']:entry.externalDependencies||[],files:[]};
 for(const f of files){const bytes=new TextEncoder().encode(f.bytes);const digest=await crypto.subtle.digest('SHA-256',bytes);manifest.files.push({name:f.name,size:bytes.length,sha256:[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('')});}
 files.push({name:'package-manifest.json',bytes:JSON.stringify(manifest,null,2)});validatePackageFiles(files);return files;
}
export const DISTRIBUTION_CHANNELS=['standalone-site','wix-embed','lead-magnet','affiliate-tool'];
const clean=value=>String(value??'').trim();
export function distributionHandoffUrl(entry,config={},origin='https://flash-ui-portfolio.vercel.app'){
 const url=new URL('/build/distribute/',origin);url.searchParams.set('asset',entry.previewPath);
 const values={title:entry.title,brand:config.brand,audience:config.audience,ctaLabel:config.action,value:entry.description,disclosure:config.disclosure};
 for(const [key,value] of Object.entries(values))if(clean(value))url.searchParams.set(key,clean(value).slice(0,2000));
 return url.href;
}
export function distributionPrefillFromParams(params){
 const values={};for(const key of ['title','brand','audience','ctaLabel','value','disclosure']){const value=params.get(key);if(value)values[key]=value.slice(0,2000)}return values;
}
const label=channel=>({'standalone-site':'Standalone static site','wix-embed':'Wix/hosted iframe embed','lead-magnet':'Lead magnet / qualification','affiliate-tool':'Affiliate or referral distribution'})[channel]||'Unknown';
export function distributionBrief(entry,config={},origin='https://flash-ui-portfolio.vercel.app'){
 const channel=config.channel||'standalone-site';
 if(!DISTRIBUTION_CHANNELS.includes(channel))throw Error('Unsupported distribution channel');
 const url=new URL(entry.previewPath,origin);
 if(url.protocol!=='https:'&&url.protocol!=='http:')throw Error('Invalid preview URL');
 const target=clean(config.action)||'[DEFINE PRIMARY CTA]';
 const disclosure=clean(config.disclosure);
 if(channel==='affiliate-tool'&&!disclosure)throw Error('Add the approved referral/affiliate disclosure before exporting an affiliate distribution bundle.');
 const iframe='<iframe title="'+String(entry.title||'Flash UI example').replace(/[<>"]/g,'')+'" src="'+url.href+'" loading="lazy" style="border:0;width:100%;min-height:650px"></iframe>';
 const lines=[
  '# Distribution handoff — '+entry.title,'',
  'Status: configuration-only; no campaign, CRM, form endpoint, referral tracking, lender or payment integration has been activated.',
  'Channel: '+label(channel),
  'Brand: '+(clean(config.brand)||'[BRAND TO CONFIGURE]'),
  'Audience: '+(clean(config.audience)||'[TARGET AUDIENCE]'),
  'Primary CTA: '+target,
  'Source preview: '+url.href,
  'Source package: '+(entry.sourcePath||'[NOT RECORDED]'),
  '',
  '## Embed / landing placement',
  channel==='standalone-site'?'Host the extracted static files as a standalone site. Verify public URLs, asset paths and responsive behavior before release.':channel==='lead-magnet'?'Use a branded landing page with a clear benefit and approved consent-based form. No form handler is included.':iframe,
  '',
  '## Disclosure and consent',
  disclosure||'[ADD REQUIRED PRIVACY, PARTNER AND/OR AFFILIATE DISCLOSURES FOR YOUR USE CASE]',
  'Do not silently collect lead data, transmit identifiers or claim compensation without agreements and disclosure review.',
  '',
  '## Attribution and integrations to configure',
  'Tracking: NOT CONNECTED. Define a server-side or approved external attribution provider before sharing tracked links.',
  'Forms/CRM: NOT CONNECTED. Review data minimization, consent, webhook signature verification and service configuration.',
  'Funding/affiliate terms: NOT VERIFIED. Confirm partner permissions, compensation and relevant jurisdiction requirements.',
  '',
  '## Release checks',
  '- Replace placeholders and verify claims and disclosures.',
  '- Confirm all package files exist and URLs resolve on the chosen host.',
  '- Check responsive layout, accessibility, security headers and CSP/iframe policy.',
  '- Test a consented end-to-end conversion using the real approved endpoint; never assume success based on UI alone.',
  '- Confirm published route and monitor post-release behavior.'
 ];
 return lines.join('\n')+'\n';
}
export async function staticSourceManifest(entry,files,cryptoImpl=globalThis.crypto){
 if(!Array.isArray(files)||!files.length)throw Error('No verified source files to package');
 const all=[];const names=new Set();
 for(const f of files){
  if(!f.name||names.has(f.name)||!f.source?.startsWith('/sites/')||f.source.includes('..'))throw Error('Unsafe or duplicate source file in package');
  names.add(f.name);
  const hash=await cryptoImpl.subtle.digest('SHA-256',f.bytes);
  all.push({name:f.name,source:f.source,size:f.bytes.byteLength,sha256:[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('')});
 }
 return {schema:'flash-ui-static-package/v1',readiness:'source-backed-not-deployed',source:{title:entry.title,previewPath:entry.previewPath,sourcePath:entry.sourcePath,sourceUrl:entry.sourceUrl||''},externalDependencies:entry.externalDependencies||[],files:all,notes:['Hashes verify included source bytes at time of browser export','No backend, API, tracking, user authentication or payment integration is asserted','Original source remains unchanged in the repository']};
}
