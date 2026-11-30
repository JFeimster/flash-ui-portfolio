const $=id=>document.getElementById(id);
const text=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=value;return n};
const params=new URLSearchParams(location.search);
let entries=[],overrides=[];
const fields=x=>[x.label,x.id,x.group,x.priority,x.status,x.action,x.evidence?.reason,x.evidence?.originalPath,x.evidence?.archive,x.evidence?.route].join(' ').toLowerCase();
const rank={P0:0,P1:1,P2:2,P3:3};
function draw(){
 const words=$('search').value.trim().toLowerCase().split(/\s+/).filter(Boolean),category=$('category').value,priority=$('priority').value;
 const found=entries.filter(x=>(!category||x.group===category)&&(!priority||x.priority===priority)&&words.every(w=>fields(x).includes(w))).sort((a,b)=>rank[a.priority]-rank[b.priority]||a.label.localeCompare(b.label));
 const box=$('cards');box.replaceChildren();$('count').textContent=found.length+' of '+entries.length+' recorded exceptions';
 for(const item of found){
  const card=text('article','item');
  card.append(text('span','tag',item.priority+' / '+item.group+' / '+item.status),text('h2','',item.label),text('p','',item.evidence.reason||'Review source evidence'));
  const action=text('p','',item.action);card.append(action);
  const fix=overrides.find(o=>o.slug===item.evidence.slug&&o.sourceOriginalPath===item.evidence.originalPath);
  if(fix){const link=text('a','','Inspect external destination ↗');link.href=fix.destination;link.target='_blank';link.rel='noopener noreferrer';card.append(link);card.append(text('p','note','Navigation correction available; external site uptime is not verified.'))}
  if(item.evidence.originalPath){const path=text('code','',item.evidence.originalPath);path.style.overflowWrap='anywhere';card.append(path)}
  box.append(card);
 }
 if(!found.length)box.append(text('p','empty','Nothing matches these filters.'));
}
async function main(){
 try{
  const [a,b]=await Promise.all(['/data/maintenance-action-queue.json','/data/asset-route-overrides.json'].map(async path=>{const r=await fetch(path);if(!r.ok)throw Error('Could not load '+path);return r.json()}));
  if(a.schema!=='flash-ui-maintenance-triage/v1'||a.count!==a.items?.length||b.schema!=='flash-ui-route-overrides/v1')throw Error('Invalid source inventory');
  entries=a.items;overrides=b.entries||[];
  $('sourceStatus').textContent='Source report: '+a.sourceGeneratedAt+' · '+a.count+' recorded issues · 5 external navigation overrides available. No repair is executed from this page.';
  $('search').value=params.get('q')||'';$('category').value=['preview','route','archive','framework'].includes(params.get('group'))?params.get('group'):'';$('priority').value=['P0','P1','P2','P3'].includes(params.get('priority'))?params.get('priority'):'';
  for(const id of ['search','category','priority'])$(id).addEventListener(id==='search'?'input':'change',()=>{draw();const u=new URL(location.href);for(const [key,value] of Object.entries({q:$('search').value,group:$('category').value,priority:$('priority').value})){if(value)u.searchParams.set(key,value);else u.searchParams.delete(key)}history.replaceState(null,'',u.pathname+u.search)});
  $('reset').addEventListener('click',()=>{$('search').value='';$('category').value='';$('priority').value='';history.replaceState(null,'',location.pathname);draw()});draw();
 }catch(err){$('count').textContent='Queue unavailable';$('sourceStatus').textContent=err.message}
}
main();
