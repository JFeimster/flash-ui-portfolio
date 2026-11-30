// Distribution is a portable handoff, not an activated campaign or live referral program.
export const DISTRIBUTION_CHANNELS=['standalone-site','wix-embed','lead-magnet','affiliate-tool'];
const clean=value=>String(value??'').trim();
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
