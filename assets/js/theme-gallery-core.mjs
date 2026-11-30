export function examplesFor(themeId,rows) {
 return rows.filter(row=>(row.catalog?.designThemeIds||[]).includes(themeId))
  .map(row=>({id:row.id,title:row.title,path:row.path,image:row.variants?.find(variant=>variant.designThemeIds?.includes(themeId)&&variant.preview?.image)?.preview?.image||row.image||'',evidence:'Explicit Catalog v2 theme ID'}));
}
export function recommendThemes(query,themes,limit=5) {
 const brief=typeof query==='object'&&query?query:{idea:String(query||'')};
 const groups={productType:[brief.productType,brief.product||brief.product_type],audience:[brief.audience,brief.audiences],purpose:[brief.purpose,brief.useCase,brief.problem,brief.idea],interaction:[brief.interactions,brief.interaction,brief.features],style:[brief.visualStyle,brief.designDirection]};
 const terms={productType:{dashboard:['dashboard','console','bento','fintech'],calculator:['calculator','tool','utility','decision'],directory:['directory','catalog','library','marketplace'],generator:['generator','creative','tool'],marketplace:['marketplace','directory','catalog']},audience:{broker:['broker','funding','finance','partner'],founder:['founder','entrepreneur','business','fintech'],creator:['creator','creative','editorial'],customer:['consumer','customer','commerce']},purpose:{calculate:['calculator','estimator','utility','decision'],discover:['directory','catalog','editorial'],compare:['decision','finance','utility'],create:['creative','generator','tool'],monitor:['dashboard','console','data']},interaction:{filter:['directory','catalog','interface'],form:['interface','utility','tool'],dashboard:['dashboard','console','bento'],calculator:['utility','tool','interface']}};
 const wordsBy=Object.fromEntries(Object.entries(groups).map(([key,values])=>{const words=new Set(values.flatMap(value=>String(value||'').toLowerCase().match(/[a-z0-9]{4,}/g)||[]));for(const [prefix,aliases] of Object.entries(terms[key]||{}))if([...words].some(word=>word.includes(prefix)||aliases.some(alias=>word.includes(alias))))aliases.forEach(alias=>words.add(alias));return[key,words]}));
 return themes.map(theme=>{
  const fields={style:[...(theme.keywords||[]),theme.name,theme.concept],purpose:theme.bestFor||[],interaction:[...(theme.components||[]),...(theme.layout?.principles||[]),theme.motion],audience:theme.audiences||[]};
  const reasons=[];
  for(const [dimension,values] of Object.entries(fields)){
   const queryDimensions=dimension==='style'?['style','productType','purpose','interaction']:dimension==='purpose'?['purpose','productType']:dimension==='interaction'?['interaction','productType']:['audience'];
   const source=new Set(queryDimensions.flatMap(key=>[...(wordsBy[key]||[]) ]));
   const matches=[...new Set(values.flatMap(value=>String(value||'').toLowerCase().match(/[a-z0-9]{4,}/g)||[]))].filter(word=>source.has(word));
   if(matches.length)reasons.push({dimension,matches});
  }
  const matches=[...new Set(reasons.flatMap(reason=>reason.matches))];
  const score=reasons.reduce((sum,reason)=>sum+reason.matches.length*(reason.dimension==='style'?2:1),0);
  return {theme,matches,reasons,score,evidence:'inferred from canonical theme language; not a verified project association'};
 }).filter(item=>item.score).sort((a,b)=>b.score-a.score||a.theme.name.localeCompare(b.theme.name)).slice(0,limit);
}

export function relatedThemes(theme,themes,limit=4){
 if(!theme)return[];
 const source=new Set([...(theme.keywords||[]),...(theme.bestFor||[])].flatMap(value=>String(value).toLowerCase().match(/[a-z0-9]{4,}/g)||[]));
 return themes.filter(item=>item.id!==theme.id).map(item=>{const shared=[...(item.keywords||[]),...(item.bestFor||[])].flatMap(value=>String(value).toLowerCase().match(/[a-z0-9]{4,}/g)||[]).filter(word=>source.has(word));return{theme:item,matches:[...new Set(shared)],score:new Set(shared).size};}).filter(item=>item.score).sort((a,b)=>b.score-a.score||a.theme.name.localeCompare(b.theme.name)).slice(0,limit);
}

export function themeSuggestionsForProject(project,query,themes,limit=5){
 if(!project)return recommendThemes(query,themes,limit);
 const associations=new Map();for(const id of project.catalog?.designThemeIds||[])associations.set(id,project.id);
 for(const variant of project.variants||[])for(const id of variant.designThemeIds||[])associations.set(id,variant.id);
 const verified=[...associations].map(([id,sourceId])=>{const theme=themes.find(item=>item.id===id);return theme?{theme,matches:[],reasons:[{dimension:'verified association',matches:[sourceId]}],score:Infinity,verified:true,evidence:`Explicit Catalog v2 theme ID on ${sourceId}`} : null;}).filter(Boolean);
 const inferred=recommendThemes(query,themes,limit).filter(item=>!associations.has(item.theme.id)).map(item=>({...item,verified:false}));
 return [...verified,...inferred].slice(0,limit);
}

export function designDirection(theme,project='the project'){
 if(!theme)return'';
 return `Design direction for ${project}\nApply the canonical ${theme.name} theme (${theme.id}) as a coherent visual system. Concept: ${theme.concept}\nPalette: ${Object.entries(theme.palette||{}).map(([key,value])=>`${key} ${value}`).join(', ')}.\nTypography: ${Object.entries(theme.typography||{}).map(([key,value])=>`${key}: ${value}`).join('; ')}.\nLayout: ${(theme.layout?.principles||[]).join('; ')}. Components: ${(theme.components||[]).join('; ')}.\nImagery: ${theme.imagery||'choose imagery that supports the product'}. Motion: ${theme.motion||'keep motion restrained'}.\nPreserve clear hierarchy, accessible contrast, keyboard-visible focus, reduced-motion support, and familiar essential controls. Adapt the direction to product needs; do not copy an existing project screenshot or source design.`;
}
