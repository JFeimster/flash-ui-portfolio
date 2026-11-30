import { createZip } from './zip-store.mjs';
import { assetBuildUrl, validatePackageFiles } from './product-factory-core.mjs';
import { distributionBrief, distributionHandoffUrl, staticSourceManifest } from './asset-distribution-core.mjs';

const shell = document.querySelector('#assetShell');
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const route = new URLSearchParams(location.search).get('asset');
const slug = value => String(value).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55);
const textFiles = entry => entry.files.map(file => file.name).join(', ');
function customizationPrompt(entry, config = {}) {
  return `Customize the static site "${entry.title}" using the attached project files.\n\n` +
    `Preview route: ${entry.previewPath}\nCategory: ${entry.category || 'Static site'}\n` +
    `New brand: ${config.brand || '[your brand]'}\nAudience: ${config.audience || '[your audience]'}\nPrimary action: ${config.action || '[your primary action]'}\n` +
    `${entry.variantNumber ? `Variant: ${entry.variantNumber}\n` : ''}` +
    `${entry.description ? `Current description: ${entry.description}\n` : ''}` +
    `\nActual files in this package: ${textFiles(entry)}.\n\n` +
    `Keep index.html as the entrypoint. Preserve working interactions and local asset paths. ` +
    `Replace the current branding, copy, imagery, links, and calls to action with my supplied details. ` +
    `If details are missing, mark them as placeholders instead of inventing claims or connected services. ` +
    `Keep the project as static HTML/CSS/JavaScript unless I request another stack. ` +
    `Check the layout on mobile and desktop, test links and scripts, and list any external fonts or services that still need setup.\n` +
    `External dependencies found in source: ${(entry.externalDependencies || []).join(', ') || 'none detected'}.\n`;
}
function readme(entry) {
  return `# ${entry.title}\n\nThis ZIP contains the static source files shown in the Flash UI Portfolio. ` +
    `The site entrypoint is index.html. No npm install or build is required.\n\n` +
    `## Local preview\n\n1. Extract this ZIP.\n2. Open a terminal in the extracted folder.\n3. Run: python -m http.server 4173\n4. Open http://127.0.0.1:4173/\n\n` +
    `## Customize\n\nEdit index.html and the included CSS/JS/assets. Use CUSTOMIZE.md as a starting prompt. ` +
    `External fonts or services referenced by the source may need your own setup.\n\n` +
    `## Publish\n\nDeploy the extracted folder as a static site using your preferred host. ` +
    `For Vercel CLI, run npx vercel in this folder, then npx vercel --prod when you are ready to publish. ` +
    `Review links, forms, content, and any external dependencies before publishing.\n\n` +
    `Source preview: ${entry.previewPath}\nFiles: ${textFiles(entry)}\nExternal dependencies: ${(entry.externalDependencies || []).join(', ') || 'none detected'}\n`;
}
function unavailable() {
  shell.innerHTML = `<nav><a href="/sites/">← Portfolio</a></nav><h1>Asset package unavailable</h1><p>This preview does not have a verified static source package.</p>`;
}
async function init() {
  const response = await fetch('/data/asset-packages.json');
  if (!response.ok) throw new Error('Asset package list unavailable.');
  const manifest = await response.json();
  const entry = manifest.entries?.[route];
  const review = manifest.review?.[route];
  if (!entry && !review) return unavailable();
  if (review) {
    document.title = `Inspect ${review.title} · Flash UI Portfolio`;
    const isExternal = /^https?:\/\//.test(review.previewPath || '');
    shell.innerHTML = `<nav><a href="/sites/">← Portfolio</a></nav><header><p class="eyebrow">${esc(review.status)}</p><h1>Inspect ${esc(review.title)}</h1><p>${esc(review.reason)}</p><div class="asset-actions">${review.previewPath ? `<a class="asset-link" href="${esc(review.previewPath)}" target="_blank" rel="noopener noreferrer">${isExternal ? 'Open external application' : 'Open preview'} ↗</a>` : ''}${review.sourceUrl ? `<a class="asset-link" href="${esc(review.sourceUrl)}" target="_blank" rel="noopener noreferrer">View source ↗</a>` : ''}</div></header><section class="source-inspection"><h2>Reuse status</h2><p>A downloadable static package is unavailable for this asset.</p>${review.missingFiles?.length ? `<h3>Missing or nonportable references</h3><ul>${review.missingFiles.map(file => `<li><code>${esc(file)}</code></li>`).join('')}</ul>` : ''}${review.externalDependencies?.length ? `<h3>External dependencies</h3><ul>${review.externalDependencies.map(url => `<li><code>${esc(url)}</code></li>`).join('')}</ul>` : ''}</section>`;
    return;
  }
  document.title = `Use ${entry.title} · Flash UI Portfolio`;
  let prompt = customizationPrompt(entry);
  let distribution = distributionBrief(entry);
  const embed = `<iframe title="${entry.title.replaceAll('"', '&quot;')}" src="${new URL(entry.previewPath, location.origin).href}" loading="lazy" style="border:0;width:100%;height:700px"></iframe>`;
  shell.innerHTML = `<nav><a href="/sites/">← Portfolio</a><a href="${esc(entry.previewPath)}" target="_blank" rel="noopener">Open original ↗</a></nav>
    <header><p class="eyebrow">Complete static site</p><h1>Use ${esc(entry.title)}</h1><div class="asset-actions"><a class="asset-link" id="buildHandoff" href="${esc(assetBuildUrl(entry,{},location.origin))}">Adapt in Asset-to-Product →</a><a class="asset-link" id="distributionHandoff" href="${esc(distributionHandoffUrl(entry,{},location.origin))}">Customize distribution & commercialization →</a></div><p>${esc(entry.description || 'Download the source, make it yours, and publish it as a static site.')}</p>
    <div class="asset-actions"><button type="button" id="downloadAsset">Download project ZIP</button><button type="button" id="copyPrompt">Copy implementation brief</button></div><p id="assetStatus" role="status" aria-live="polite">${entry.files.length} source files included</p></header>
    <section class="preview"><div class="section-head"><h2>Live preview</h2><a href="${esc(entry.previewPath)}" target="_blank" rel="noopener">Open full size ↗</a></div><iframe src="${esc(entry.previewPath)}" title="Preview of ${esc(entry.title)}" loading="lazy"></iframe></section>
    <section class="source-inspection"><h2>Source files</h2><p>These files are included in the ZIP. Open any file to inspect the source.</p><ul class="source-files">${entry.files.map(file => `<li><a href="${esc(file.source)}" target="_blank" rel="noopener">${esc(file.name)}</a></li>`).join('')}</ul><h3>External dependencies</h3><p>${entry.externalDependencies?.length ? 'These source URLs may require a connection or your own account:' : 'No external URLs detected in the HTML or CSS.'}</p>${entry.externalDependencies?.length ? `<ul>${entry.externalDependencies.map(url => `<li><code>${esc(url)}</code></li>`).join('')}</ul>` : ''}${entry.sourceUrl ? `<a href="${esc(entry.sourceUrl)}" target="_blank" rel="noopener noreferrer">View repository source ↗</a>` : ''}</section>
    <section class="instructions"><div><h2>Implementation brief</h2><p>Set your destination details, then copy this brief with the source package.</p><div class="brief-fields"><label>Brand<input id="briefBrand" placeholder="Your brand"></label><label>Audience<input id="briefAudience" placeholder="Who it serves"></label><label>Primary action<input id="briefAction" placeholder="What visitors should do"></label><label>Distribution channel<select id="distributionChannel"><option value="standalone-site">Standalone site</option><option value="wix-embed">Wix / iframe embed</option><option value="lead-magnet">Lead magnet</option><option value="affiliate-tool">Affiliate / referral</option></select></label><label>Approved disclosure (required for affiliate handoff)<textarea id="briefDisclosure" rows="3" placeholder="Insert your approved partner/affiliate disclosure; do not fabricate terms"></textarea></label></div><pre id="promptText"></pre><h3>Distribution handoff</h3><p>Portable instructions only; no traffic, tracking or customer records are sent.</p><pre id="distributionText"></pre></div><div><h2>Embed hosted preview</h2><p>This iframe displays the existing hosted page. It does not transfer its source or functionality to your project.</p><button type="button" id="copyEmbed">Copy embed code</button><pre id="embedText"></pre><h2>Run locally</h2><ol><li>Extract the ZIP.</li><li>Open a terminal in the extracted folder.</li><li>Run <code>python -m http.server 4173</code>.</li><li>Visit <code>http://127.0.0.1:4173/</code>.</li></ol></div></section>`;
  document.querySelector('#promptText').textContent = prompt;
  document.querySelector('#embedText').textContent = embed;
  const status = document.querySelector('#assetStatus');
  const updatePrompt = () => { const config={brand: document.querySelector('#briefBrand').value.trim(), audience: document.querySelector('#briefAudience').value.trim(), action: document.querySelector('#briefAction').value.trim(), channel: document.querySelector('#distributionChannel').value, disclosure: document.querySelector('#briefDisclosure').value.trim()}; prompt=customizationPrompt(entry,config); document.querySelector('#promptText').textContent=prompt;document.querySelector('#buildHandoff').href=assetBuildUrl(entry,config,location.origin);document.querySelector('#distributionHandoff').href=distributionHandoffUrl(entry,config,location.origin); try{distribution=distributionBrief(entry,config,location.origin);document.querySelector('#distributionText').textContent=distribution;}catch(error){distribution='';document.querySelector('#distributionText').textContent=error.message;} };
  for (const id of ['briefBrand', 'briefAudience', 'briefAction','briefDisclosure','distributionChannel']) document.getElementById(id).addEventListener(id==='distributionChannel'?'change':'input', updatePrompt);
  updatePrompt();
  document.querySelector('#copyEmbed').addEventListener('click', async () => { try { await navigator.clipboard.writeText(embed); status.textContent = 'Embed code copied.'; } catch { status.textContent = 'Copy failed. Select the embed code below instead.'; } });
  document.querySelector('#copyPrompt').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(prompt); status.textContent = 'Customization prompt copied.'; }
    catch { status.textContent = 'Copy failed. Select the prompt text below instead.'; }
  });
  document.querySelector('#downloadAsset').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true; status.textContent = 'Preparing project ZIP…';
    try {
      const files = await Promise.all(entry.files.map(async file => {
        const response = await fetch(file.source);
        if (!response.ok) throw new Error(`Could not fetch ${file.name}.`);
        return { name: file.name, source: file.source, bytes: new Uint8Array(await response.arrayBuffer()) };
      }));
      if (!distribution) throw new Error('Complete the required affiliate disclosure before exporting.');
      const manifest = await staticSourceManifest(entry,files);
      const additions=[{name:'CUSTOMIZE.md',bytes:prompt},{name:'README.md',bytes:readme(entry)},{name:'DISTRIBUTION.md',bytes:distribution},{name:'package-manifest.json',bytes:JSON.stringify(manifest,null,2)+'\\n'}];
      const sourceNames=new Set(files.map(file=>file.name));
      if(additions.some(file=>sourceNames.has(file.name)))throw new Error('Source package collides with reserved export documents. Inspect the original asset before exporting.');
      files.push(...additions);
      validatePackageFiles(files);
      const blob = createZip(files);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = `${slug(entry.title)}-static-site.zip`;
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      status.textContent = `Project ZIP ready: ${files.length} files.`;
    } catch (error) { status.textContent = error.message || 'Package could not be prepared.'; }
    finally { button.disabled = false; }
  });
}
init().catch(() => { unavailable(); });
