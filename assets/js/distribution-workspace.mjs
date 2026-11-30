import {setupStudio} from './distribution-studio.mjs';
import {WIDGETS,KIT_TYPES,normalizeDistribution,attributionUrl,hostedWidget,embedCode,commercializationBrief,distributionPackage,destinationUrl,distributionPrefillFromParams} from './asset-distribution-core.mjs';
import {readWorkspaceState,writeWorkspaceState} from './portfolio-workspace-core.mjs';
import {loadBuildQueue,saveBuildQueue,createBuildConfiguration} from './product-factory-core.mjs';
import {createZip,validateStoredZip} from './zip-store.mjs';
import {normalizeCatalog} from './catalog-core.mjs';
const $=id=>document.getElementById(id),form=$('settings');let products=[],current=null,activeId='',config={},state=readWorkspaceState();
const status=text=>$('status').textContent=text;
const download=(name,data,type='text/plain')=>{const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
function ensureCaptureControls(){
 $('preview').sandbox.add('allow-forms');
 if(form.elements.namedItem('captureMode'))return;
 const destination=$('leadDestination');if(!destination)return;
 const mode=document.createElement('label');mode.textContent='Capture status';
 mode.innerHTML+=' <select name="captureMode" id="captureMode"><option value="not-connected">Not connected</option><option value="local-demo">Browser-local consent test</option></select>';
 const disclosure=document.createElement('label');disclosure.textContent='Disclosure version';
 disclosure.innerHTML+=' <input name="disclosureVersion" id="disclosureVersion" value="v1" maxlength="120">';
 destination.closest('label').after(mode,disclosure);
}
async function textFile(path){const r=await fetch(path);if(!r.ok)throw Error(`Required source unavailable: ${path}`);return (await r.text()).replace(/\r\n?/g,'\n');}
function collect(){return normalizeDistribution({...config,...Object.fromEntries(new FormData(form)),asset:current?.route||'',widget:current?.widget||'',buildId:config.buildId||current?.buildId||'',brief:$('brief').value});}
function populate(){const filter=$('productSearch').value.toLowerCase(),collection=state.collections.find(x=>x.id===$('collection').value);const candidates=products.filter(p=>(!filter||`${p.title} ${p.description||''}`.toLowerCase().includes(filter))&&(!collection||collection.assetIds.some(id=>[p.id,p.route,p.title,...(p.catalogIds||[])].includes(id))));$('product').replaceChildren(...candidates.map(p=>new Option(p.title,p.id)));if(current&&candidates.includes(current))$('product').value=current.id;else selectProduct();}
function selectProduct(){current=products.find(p=>p.id===$('product').value);if(!current){$('eligibility').textContent='No matching products. Clear the search or collection filter.';return;}config=normalizeDistribution(current.distribution||{...config,title:current.title,brief:'',asset:current.route,widget:current.widget||'',buildId:current.buildId||'',audience:current.audience||''});fill(config);render();}
function fill(c){for(const [key,value] of Object.entries(c)){const field=form.elements.namedItem(key);if(field)field.value=value;}$('brief').value=c.brief||'';}
function render(){
 if(!current)return;
 config=collect();
 const kind=current.widget?'Runnable static package · live local utility':current.buildId?'Concept / specification':current.files?.length?'Source-backed starter · runtime and redistribution rights require review':'Reference-only prototype';
 $('eligibility').textContent=`${kind}. Purpose: ${current.description||'See the product reference'}. Implementation: ${current.widget?'Static HTML + local ES modules':current.framework||'Recorded source only'}. Dependencies: ${current.widget?'No external runtime dependencies':(current.externalDependencies||[]).join(', ')||'Not independently verified'}. Integrations: none verified. Channels: ${current.widget?'embed, standalone, lead magnet, affiliate handoff':'lead magnet and affiliate planning'}.`;
 const links=document.getElementById('sourceLinks');links.replaceChildren();if(current.widget){for(const [label,url] of [['Calculator definitions','/assets/js/business-calculator-config.mjs'],['Loan / runway source','/assets/js/business-calculators-core.mjs'],['Working-capital source','/assets/js/extra-financial-calculators-core.mjs']]){const a=document.createElement('a');a.textContent=label+' ↗ ';a.href=url;a.target='_blank';a.rel='noopener';links.append(a);}}else if(current.sourcePath){links.textContent='Source reference: '+current.sourcePath;} $('preview').hidden=!current.widget;
 $('previewNote').textContent=current.widget?(config.captureMode==='local-demo'?'Actual calculator runtime. Branding, CTA and a browser-local consent test are applied. Test submissions stay in this browser and are not delivered.':'Actual calculator runtime. Branding and CTA are applied in this preview. Capture is not connected.'):'Reference only: customization is a brief; no working widget is claimed.';
 $('external').href=current.route||'/build/';
 for(const o of $('kit').options)o.disabled=!current.widget&&['website-embed','standalone-tool'].includes(o.value);
 if($('kit').selectedOptions[0]?.disabled)$('kit').value='lead-magnet';
 try{
  if(config.leadDestination)destinationUrl(config.leadDestination);
  $('attribution').value=config.cta?attributionUrl(config.cta,config):'CTA destination unconfigured.';
  $('embed').value=current.widget?embedCode(config,location.origin):'No validated hosted widget for this source.';
  if(current.widget){const next=hostedWidget(config,location.origin);if($('preview').src!==next)$('preview').src=next;$('external').href=next;}
  if(!$('brief').value)$('brief').value=commercializationBrief(config,current);
  status(config.captureMode==='local-demo'?'Configuration updated. Browser-local consent testing is enabled; no external tracking, form delivery or CRM is activated.':'Configuration updated. No external tracking, forms or CRM activated.');
 }catch(e){$('embed').value='';$('attribution').value='';$('preview').removeAttribute('src');status(e.message);throw e;}
}
function savedOptions(){state=readWorkspaceState();$('saved').replaceChildren(new Option('Choose a saved configuration',''),...state.distributions.map(x=>new Option(x.name,x.id)));}
function restore(c){const normalized=normalizeDistribution(c);current=products.find(x=>normalized.buildId?x.buildId===normalized.buildId:x.route===normalized.asset)||products.find(x=>x.widget&&x.widget===normalized.widget);if(!current)throw Error('The saved source is unavailable; original saved data has been preserved.');$('productSearch').value='';$('collection').value='';populate();$('product').value=current.id;config=normalized;fill(config);render();}
const action=fn=>async event=>{event?.preventDefault();try{await fn()}catch(e){status(e.message)}};
async function init(){
 ensureCaptureControls();
 const packages=JSON.parse(await textFile('/data/asset-packages.json'));
 products=Object.entries(WIDGETS).map(([widget,w])=>({...w,id:`widget:${widget}`,widget,description:w.purpose}));
 products.push(...Object.entries(packages.entries||{}).map(([route,p])=>({...p,route,id:route})),...Object.entries(packages.review||{}).map(([route,p])=>({...p,route,id:route})));
 const [routes,showcase,previews,themes,registry,groups,contracts,external]=await Promise.all(['asset-route-resolution.json','asset-showcase.json','asset-previews.json','transferable-design-themes.json','site-registry.json','asset-groups.json','variant-route-contracts.json','external-project-references.json'].map(async name=>JSON.parse(await textFile('/data/'+name))));
 const catalog=normalizeCatalog({routes,showcase,previews,themes,registry:Array.isArray(registry)?registry:[],groups,contracts,external});
 for(const row of catalog){const paths=[row.path,row.previewPath,...(row.members||[]).flatMap(x=>[x.path,x.previewPath])].filter(Boolean);const matches=products.filter(p=>paths.includes(p.route));if(matches.length){for(const p of matches){p.catalogIds=[...(p.catalogIds||[]),row.id];p.category=row.category;p.catalog=row.catalog;}}else products.push({id:row.id,route:row.previewPath||row.path||'',title:row.title,description:row.description,category:row.category,catalog:row.catalog,framework:(row.catalog?.architecture||[]).join(', '),catalogIds:[row.id]});}
 for(const item of loadBuildQueue().items){const s=item.specification;products.push({id:`build:${item.id}`,buildId:item.id,title:`Build: ${s.name}`,description:s.purpose,audience:s.audience,route:s.functionalSource?.url||'',framework:s.framework,distribution:s.distribution,widget:Object.keys(WIDGETS).find(k=>WIDGETS[k].route===s.functionalSource?.url)});}
 for(const c of state.collections)$('collection').add(new Option(c.name,c.id));
 populate();savedOptions();
 for(const button of document.querySelectorAll('[data-product-preset]'))button.addEventListener('click',action(async()=>{
  const name=button.dataset.productPreset;
  if(!/^[a-z0-9-]+$/.test(name))throw Error('Invalid product preset.');
  const raw=await textFile('/data/distribution-presets/batch-54/'+name+'.json');
  if(raw.length>100000)throw Error('Product preset exceeds 100 KB.');
  const preset=JSON.parse(raw);if(preset.version!==1)throw Error('Unsupported campaign schema.');
  restore(preset);activeId='';status('Product preset loaded. Review and edit before saving or exporting; no external destination is connected.');
 }));
 const params=new URLSearchParams(location.search),requested=products.find(x=>params.get('build')?x.buildId===params.get('build'):x.route===params.get('asset')||x.widget===params.get('widget'));
 if(requested){$('product').value=requested.id;selectProduct();const handoff=distributionPrefillFromParams(params);if(Object.keys(handoff).length){config=normalizeDistribution({...config,...handoff});fill(config);render();}}
 if(params.get('context')==='tool-factory'){const raw=sessionStorage.getItem('flash-ui-distribution-handoff');if(raw){const s=JSON.parse(raw);products.push({id:'tool-factory-handoff',title:s.title||'Tool Factory specification',description:s.description||s.purpose||'Generated tool specification; export runnable source from Tool Factory.',route:'/factory/'});populate();$('product').value='tool-factory-handoff';selectProduct();}}
 $('product').addEventListener('change',action(()=>{activeId='';selectProduct()}));$('productSearch').addEventListener('input',action(populate));$('collection').addEventListener('change',action(populate));form.addEventListener('submit',action(render));
 $('regenerate').onclick=action(()=>{$('brief').value=commercializationBrief(collect(),current);status('Regenerated deterministic brief.');});
 $('exportKit').onclick=action(async()=>{render();const files=await distributionPackage(collect(),$('kit').value,{origin:location.origin,loadText:textFile,entry:current});const zip=createZip(files);await validateStoredZip(zip,files);download(`flash-ui-${$('kit').value}.zip`,zip);status(`Validated ${files.length} files and manifest hashes; ZIP downloaded.`);});
 $('copyEmbed').onclick=action(async()=>{render();if(!current.widget)throw Error('No supported widget selected.');await navigator.clipboard.writeText($('embed').value);status('Embed copied.');});
 $('copyLink').onclick=action(async()=>{render();if(!collect().cta)throw Error('Configure a CTA destination.');await navigator.clipboard.writeText($('attribution').value);status('URL copied.');});
 $('exportBrief').onclick=action(()=>download('commercialization.md',$('brief').value,'text/markdown'));
 $('exportConfig').onclick=action(()=>{render();download('campaign.json',JSON.stringify(collect(),null,2),'application/json');});
 $('save').onclick=action(()=>{render();state=readWorkspaceState();activeId=activeId||crypto.randomUUID();const item={id:activeId,name:collect().title||current.title,config:collect()};state.distributions=state.distributions.filter(x=>x.id!==activeId);state.distributions.push(item);writeWorkspaceState(state);savedOptions();$('saved').value=activeId;status('Configuration saved in this browser.');});
 $('restore').onclick=action(()=>{const saved=readWorkspaceState().distributions.find(x=>x.id===$('saved').value);if(!saved)throw Error('Choose a saved configuration.');restore(saved.config);activeId=saved.id;status('Saved configuration restored.');});
 $('importConfig').onclick=()=>$('configFile').click();$('configFile').onchange=action(async()=>{const f=$('configFile').files[0];if(!f)return;if(f.size>100000)throw Error('Campaign file exceeds 100 KB.');const c=JSON.parse(await f.text());if(c.version!==1)throw Error('Unsupported campaign schema.');restore(c);activeId='';status('Imported configuration. Save to retain it.');});
 $('saveBuild').onclick=action(()=>{render();const c=collect(),q=loadBuildQueue();let item=q.items.find(x=>x.id===c.buildId);if(!item){item=createBuildConfiguration({name:c.title||current.title,purpose:c.value||current.description,audience:c.audience,functionalSource:{title:current.title,url:current.route},framework:'Static HTML'});q.items.push(item);}item.specification.distribution=c;item.specification.commercializationBrief=$('brief').value;saveBuildQueue(q);config.buildId=item.id;status('Distribution configuration and editable plan attached to the existing build queue.');});
}
init().then(()=>setupStudio({getProducts:()=>products,getCurrent:()=>current,readWorkspaceState,writeWorkspaceState,selectProduct,populate,restore,fill,collect,render,savedOptions,status,clearActive:()=>{activeId='';}})).catch(e=>status(`Distribution workspace could not initialize: ${e.message}`));
