import { normalizeCatalog } from './catalog-core.mjs';
import { briefMarkdown, createRemixBrief, readWorkspaceState, writeWorkspaceState } from './portfolio-workspace-core.mjs';

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
const list = value => Array.isArray(value) ? value : value ? [value] : [];
const safeUrl = value => { if (!value || typeof value !== 'string') return ''; try { const u = new URL(value, location.origin); return ['http:','https:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };
const key = 'flash-ui-portfolio-workspace-v1';
const describeTheme = theme => [
  `${theme.name}: ${theme.concept || ''}`,
  `Palette: ${Object.entries(theme.palette || {}).map(([name,color])=>`${name} ${color}`).join(', ')}`,
  `Typography: ${Object.values(theme.typography || {}).join('; ')}`,
  `Layout: ${(theme.layout?.principles || []).join('; ')}. Density: ${theme.layout?.density || 'not specified'}`,
  `Components: ${(theme.components || []).join(', ')}`,
  `Imagery: ${theme.imagery || 'not specified'}`,
  `Motion: ${theme.motion || 'not specified'}`,
  `Guardrails: ${(theme.guardrails || []).join('; ')}`
].join('\n');

async function loadRows() {
  const read = async name => { try { const r = await fetch(`/data/${name}`); return r.ok ? await r.json() : {}; } catch { return {}; } };
  const [routes, showcase, previews, themes, registry, groups, contracts, external, packages] = await Promise.all(['asset-route-resolution.json','asset-showcase.json','asset-previews.json','transferable-design-themes.json','site-registry.json','asset-groups.json','variant-route-contracts.json','external-project-references.json','asset-packages.json'].map(read));
  const rows = normalizeCatalog({ routes, showcase, previews, themes, registry: Array.isArray(registry) ? registry : [], groups, contracts, external });
  return { rows, themes: themes.themes || [], packages: packages.entries || {}, showcase: showcase.projects || {}, previews: previews.projects || {}, external: external.projects || [] };
}
const selectedFromUrl = () => new URLSearchParams(location.search).getAll('asset').concat((new URLSearchParams(location.search).get('assets') || '').split(',')).filter(Boolean);
const pickRows = (rows, ids) => ids.map(id => rows.find(row => row.id === id || row.path === id || row.previewPath === id)).filter(Boolean);
const cardImage = row => row.image && row.image.startsWith('/assets/previews/') ? `<img class="workspace-preview" src="${esc(row.image)}" alt="Cached interface preview for ${esc(row.title)}" loading="lazy" decoding="async">` : `<div class="workspace-preview-missing">Cached screenshot unavailable</div>`;
const framework = row => list(row.catalog?.architecture).join(', ') || 'Not recorded';
const themesText = (row, themes) => list(row.catalog?.designThemeIds).map(id => themes.find(item => item.id === id)?.name || id).join(', ') || 'Not recorded';
function download(name, content, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content],{type})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href),1000); }

async function init() {
  const page = document.body.dataset.workspace;
  if (!page) return;
  const data = await loadRows();
  const { rows, themes } = data;
  let saved = readWorkspaceState();
  const save = () => { saved = writeWorkspaceState(saved); };
  if (page === 'compare') {
    try { const legacy=JSON.parse(localStorage.getItem('flash-ui-saved-projects')||'[]'); if(Array.isArray(legacy)) saved.favorites=[...new Set([...saved.favorites,...legacy.filter(id=>typeof id==='string')])]; } catch {}
  }
  const rowOptions = `<option value="">Choose project</option>${rows.filter(row => row.path).map(row => `<option value="${esc(row.id)}">${esc(row.title)}</option>`).join('')}`;
  if (page === 'project') {
    const id = new URLSearchParams(location.search).get('id');
    const row = rows.find(item => item.id === id);
    if (!row) { $('#workspaceContent').innerHTML = '<section class="empty"><h2>Project not found</h2><p>This project ID is not in the current catalog.</p><a class="btn" href="/sites/">Back to explorer</a></section>'; return; }
    let sourcePrompt='';
    try { const response=await fetch(`/data/idea-prompts/${encodeURIComponent(row.id)}.json`); if(response.ok){const promptRecord=await response.json();if(typeof promptRecord.prompt==='string')sourcePrompt=promptRecord.prompt;} } catch {}
    const repo = safeUrl(row.catalog.repositoryUrl), deploy = safeUrl(row.catalog.productionUrl);
    const variations = row.variants.map((variant,i) => `<article class="family-variant">${variant.preview?.image ? `<img src="${esc(variant.preview.image)}" alt="Cached preview of ${esc(variant.title || `${row.title}, variation ${i+1}`)}" loading="lazy">` : '<div class="workspace-preview-missing">No cached screenshot</div>'}<h3>${esc(variant.title || `${row.title} · Variation ${i+1}`)}</h3><p>${esc(themesText({catalog:{designThemeIds:variant.designThemeIds}},themes))} · ${esc(framework({catalog:row.catalog}))}</p>${variant.resolvedPath ? `<a class="btn" href="${esc(variant.resolvedPath)}">Open implementation</a>` : ''}</article>`).join('');
    const sourceRows = row.members.map(item => `<li>${item.resolvedPath ? `<a href="${esc(item.resolvedPath)}">${esc(item.title)}</a>` : esc(item.title)} <span>${esc(item.resolutionStatus || 'source record')}</span>${item.sourceUrl && safeUrl(item.sourceUrl) ? ` · <a target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(item.sourceUrl))}">Source</a>` : ''}</li>`).join('');
    const implementationCount=row.variants.length || row.members.filter(item=>item.resolutionStatus==='resolved' && item.resolvedPath).length;
    const reusePath=row.previewPath || row.path;
    $('#workspaceContent').innerHTML = `<header class="workspace-hero"><span class="eyebrow">Project family</span><h1>${esc(row.title)}</h1><p>${esc(row.description || 'No project description is recorded.')}</p><div class="workspace-actions">${row.path ? `<a class="btn primary" href="${esc(row.path)}">Open preview</a>` : ''}<a class="btn" href="/remix/?primary=${encodeURIComponent(row.id)}">Remix this project</a>${row.path ? `<a class="btn" href="/compare/?asset=${encodeURIComponent(row.id)}">Compare</a>` : ''}${reusePath ? `<a class="btn" href="/build/distribute/?asset=${encodeURIComponent(reusePath)}">Distribute</a><a class="button" href="/use-asset/?asset=${encodeURIComponent(reusePath)}">Reuse asset</a>` : ''}${repo ? `<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(repo)}">Repository</a>` : ''}${deploy ? `<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(deploy)}">Deployment</a>` : ''}</div></header><dl class="workspace-metadata"><div><dt>Purpose</dt><dd>${esc(row.purpose || 'Not recorded')}</dd></div><div><dt>Audience</dt><dd>${esc(row.audience || list(row.catalog.audiences).join(', ') || 'Not recorded')}</dd></div><div><dt>Category</dt><dd>${esc(row.category)}</dd></div><div><dt>Theme</dt><dd>${esc(themesText(row,themes))}</dd></div><div><dt>Framework</dt><dd>${esc(framework(row))}</dd></div><div><dt>Implementations</dt><dd>${implementationCount} recorded</dd></div></dl>${variations ? `<section><div class="section-heading"><div><span class="eyebrow">Visual variations</span><h2>Compare the family</h2></div></div><div class="family-grid">${variations}</div></section>` : ''}${sourceRows ? `<section><div class="section-heading"><div><span class="eyebrow">Source records</span><h2>Available implementations</h2></div></div><ul class="source-records">${sourceRows}</ul></section>` : ''}${sourcePrompt ? `<section><div class="section-heading"><div><span class="eyebrow">Generation source</span><h2>Original prompt</h2></div><a class="btn" href="/data/idea-prompts/${encodeURIComponent(row.id)}.json">Prompt record JSON</a></div><details class="source-prompt"><summary>Read original prompt</summary><pre>${esc(sourcePrompt)}</pre></details></section>` : ''}<section class="collection-box"><h2>Save to a collection</h2><label>Collection<select id="collectionSelect"><option value="">Choose collection</option>${saved.collections.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label><button class="btn primary" id="addToCollection">Add project</button><a href="/compare/">Manage collections and comparisons</a><p id="collectionStatus" role="status"></p></section>`;
    $('#addToCollection')?.addEventListener('click',()=>{ const collection=saved.collections.find(c=>c.id===$('#collectionSelect').value); if(!collection) return; collection.assetIds=[...new Set([...collection.assetIds,row.id])]; save(); $('#collectionStatus').textContent=`Saved to ${collection.name}.`; });
  }
  if (page === 'compare') {
    let ids = selectedFromUrl();
    if (!ids.length) { try { ids = JSON.parse(localStorage.getItem('flash-ui-compare-v1') || '[]'); } catch {} }
    ids = Array.isArray(ids) ? ids : [];
    let compared = pickRows(rows,ids).slice(0,4);
    const render = () => {
      const cards = compared.map((row,index)=>`<article class="compare-column"><button class="remove-candidate" type="button" data-remove="${index}" aria-label="Remove ${esc(row.title)}">Remove</button>${cardImage(row)}<h2>${esc(row.title)}</h2>${row.path ? `<a class="btn" href="${esc(row.path)}">Open preview</a><div class="live-preview-host" data-live-path="${esc(row.path)}"></div>` : ''}<dl>${[['Purpose',row.purpose],['Category',row.category],['Audience',row.audience || list(row.catalog.audiences).join(', ')],['Theme',themesText(row,themes)],['Framework',framework(row)],['Layout',list(row.catalog.layoutStyles).join(', ')],['Source',row.item.sourcePath || row.item.originalPath],['Implementation',row.path ? 'Local preview available' : 'No local preview route']].map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v || 'Not recorded')}</dd></div>`).join('')}</dl></article>`).join('');
      $('#compareCandidates').innerHTML = cards || '<p class="empty">Select two to four projects from the explorer to compare cached screenshots.</p>';
      document.body.dataset.compareCount = String(compared.length);
      localStorage.setItem('flash-ui-compare-v1',JSON.stringify(compared.map(r=>r.id)));
      $('#preferredDesign').innerHTML = '<option value="">Select a preferred design</option>' + compared.map(r=>`<option value="${esc(r.id)}">${esc(r.title)}</option>`).join('');
      $('#compareToRemix').href = '/remix/?' + compared.map((r,i)=>`${i?'secondary':'primary'}=${encodeURIComponent(r.id)}`).join('&');
      $('#saveComparison').disabled = compared.length < 2;
      const collectionSelect=$('#manageCollection');
      if(collectionSelect) collectionSelect.innerHTML='<option value="">Choose collection</option>'+saved.collections.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
      const comparisonSelect=$('#savedComparison');
      if(comparisonSelect) comparisonSelect.innerHTML='<option value="">Choose saved set</option>'+saved.comparisons.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
      const listNode=$('#collectionList');
      if(listNode) listNode.innerHTML=saved.collections.length?saved.collections.map(c=>`<details><summary>${esc(c.name)} · ${c.assetIds.length} assets</summary><ul>${c.assetIds.map(id=>`<li>${esc(rows.find(r=>r.id===id)?.title||id)}</li>`).join('')}</ul></details>`).join(''):'<p>No collections yet. Create one to curate assets on this device.</p>';
    };
    $('#compareAdd').innerHTML = rowOptions;
    $('#compareAddButton').addEventListener('click',()=>{ const row=rows.find(item=>item.id===$('#compareAdd').value); if(row && compared.length<4 && !compared.some(x=>x.id===row.id)){compared.push(row);render();} });
    $('#compareCandidates').addEventListener('click',e=>{ const button=e.target.closest('[data-remove]'); if(button){compared.splice(Number(button.dataset.remove),1);render();} });
    $('#saveComparison').addEventListener('click',()=>{ if(compared.length<2)return; const name=prompt('Name this comparison','Design comparison'); if(!name)return; saved.comparisons.push({id:`comparison-${Date.now()}`,name,assetIds:compared.map(r=>r.id)}); save(); render(); $('#compareStatus').textContent=`Saved “${name}”.`; });
    $('#sendComparison').addEventListener('click',()=>{const value=compared.find(r=>r.id===$('#preferredDesign').value); if(value){$('#compareStatus').textContent=`Preferred design: ${value.title}.`; saved.comparisons.push({id:`preferred-${Date.now()}`,name:`Preferred: ${value.title}`,assetIds:compared.map(r=>r.id),preferredId:value.id});save();render();}});
    $('#restoreComparison')?.addEventListener('click',()=>{const record=saved.comparisons.find(c=>c.id===$('#savedComparison').value);if(!record)return;compared=pickRows(rows,record.assetIds).slice(0,4);render();if(record.preferredId)$('#preferredDesign').value=record.preferredId;$('#compareStatus').textContent=`Restored “${record.name}”.`;});
    $('#loadLivePreviews')?.addEventListener('click',()=>document.querySelectorAll('.live-preview-host').forEach(host=>{if(host.querySelector('iframe'))return;const frame=document.createElement('iframe');frame.src=host.dataset.livePath;frame.title=`Live preview: ${host.closest('.compare-column').querySelector('h2').textContent}`;frame.loading='lazy';frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms');host.append(frame);}));
    document.querySelectorAll('[data-compare-mode]').forEach(button=>button.addEventListener('click',()=>{document.body.dataset.compareMode=button.dataset.compareMode;}));
    $('#preferredDesign').innerHTML = '<option value="">Select a preferred design</option>';
    $('#createCollection')?.addEventListener('click',()=>{const name=$('#newCollectionName').value.trim();if(!name)return;const id=`collection-${Date.now()}`;saved.collections.push({id,name,assetIds:[]});save();$('#newCollectionName').value='';render();$('#collectionStatus').textContent=`Created “${name}”.`;});
    $('#addComparedToCollection')?.addEventListener('click',()=>{const collection=saved.collections.find(c=>c.id===$('#manageCollection').value);if(!collection)return;collection.assetIds=[...new Set([...collection.assetIds,...compared.map(r=>r.id)])];save();render();$('#collectionStatus').textContent=`Added ${compared.length} project(s) to ${collection.name}.`;});
    $('#exportCollections')?.addEventListener('click',()=>download('flash-ui-collections.json',JSON.stringify({version:1,favorites:saved.favorites,collections:saved.collections,comparisons:saved.comparisons,remixes:saved.remixes},null,2),'application/json'));
    $('#importCollections')?.addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{const imported=JSON.parse(await file.text());if(imported.version!==1||!Array.isArray(imported.collections))throw new Error('Unsupported collection export');const knownFavorites=list(imported.favorites).filter(id=>rows.some(r=>r.id===id));saved.favorites=[...new Set([...saved.favorites,...knownFavorites])];localStorage.setItem('flash-ui-saved-projects',JSON.stringify(saved.favorites));for(const c of imported.collections){if(!c||typeof c.name!=='string'||!Array.isArray(c.assetIds))continue;const existing=saved.collections.find(x=>x.id===c.id||x.name===c.name);if(existing)existing.assetIds=[...new Set([...existing.assetIds,...c.assetIds.filter(id=>rows.some(r=>r.id===id))])];else saved.collections.push({id:`collection-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name:c.name,assetIds:c.assetIds.filter(id=>rows.some(r=>r.id===id))});}save();render();$('#collectionStatus').textContent='Imported collections and matched known catalog assets.';}catch(error){$('#collectionStatus').textContent=`Import failed: ${error.message}`;}});
    render();
  }
  if (page === 'remix') {
    const params=new URLSearchParams(location.search);
    $('#primarySource').innerHTML=rowOptions; $('#secondarySource').innerHTML=rowOptions;
    $('#primarySource').value=params.get('primary')||''; $('#secondarySource').value=params.get('secondary')||'';
    $('#remixTheme').innerHTML='<option value="">Choose design theme</option>'+themes.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
    const frameworks=[...new Set(rows.flatMap(r=>list(r.catalog.architecture)))].sort(); $('#remixFramework').innerHTML='<option value="">Choose framework</option>'+frameworks.map(x=>`<option>${esc(x)}</option>`).join('');
    const renderBrief=()=>{
      const primary=rows.find(r=>r.id===$('#primarySource').value),secondary=rows.find(r=>r.id===$('#secondarySource').value),theme=themes.find(t=>t.id===$('#remixTheme').value);
      const brief=createRemixBrief({primary,secondary,purpose:$('#targetPurpose').value,audience:$('#targetAudience').value,theme:theme?describeTheme(theme):$('#themeFallback').value,framework:$('#remixFrameworkCustom')?.value.trim()||$('#remixFramework').value,functionality:$('#requiredFunctionality').value,integrations:$('#optionalIntegrations').value,instructions:$('#extraInstructions').value});
      $('#briefStructured').value=JSON.stringify(brief,null,2);
      $('#editablePrompt').value=briefMarkdown(brief);
      return brief;
    };
    $('#remixForm').addEventListener('input',renderBrief); $('#remixForm').addEventListener('change',renderBrief);
    $('#copyBrief').addEventListener('click',async()=>{ await navigator.clipboard.writeText($('#editablePrompt').value); $('#remixStatus').textContent='Prompt copied.'; });
    $('#exportMarkdown').addEventListener('click',()=>download('flash-ui-remix-brief.md',$('#editablePrompt').value,'text/markdown'));
    $('#exportJson').addEventListener('click',()=>download('flash-ui-remix-brief.json',$('#briefStructured').value,'application/json'));
    $('#saveRemix').addEventListener('click',()=>{const name=$('#remixName').value.trim()||'Saved remix';const config=Object.fromEntries(new FormData($('#remixForm')).entries());const id=`remix-${Date.now()}`;saved.remixes.push({id,name,config:{...config,brief:renderBrief(),editablePrompt:$('#editablePrompt').value}});save();$('#restoreRemix').innerHTML=saved.remixes.map(item=>`<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('');$('#restoreRemix').value=id;$('#remixStatus').textContent=`Saved “${name}” on this device.`;});
    $('#restoreRemix').innerHTML='<option value="">Choose saved remix</option>'+saved.remixes.map(item=>`<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('');
    $('#restoreRemixButton').addEventListener('click',()=>{const item=saved.remixes.find(x=>x.id===$('#restoreRemix').value);if(!item)return;for(const [name,value] of Object.entries(item.config)){const field=$(`[name="${CSS.escape(name)}"]`);if(field && typeof value==='string')field.value=value;}renderBrief();if(typeof item.config.editablePrompt==='string')$('#editablePrompt').value=item.config.editablePrompt;$('#remixStatus').textContent=`Restored “${item.name}”.`;});
    renderBrief();
  }
}

init().catch(error=>{console.error(error);const target=$('#workspaceContent')||$('#compareCandidates')||$('#remixForm'); if(target) target.insertAdjacentHTML('beforebegin','<p class="empty" role="alert">Workspace data could not be loaded. Reload to try again.</p>');});
