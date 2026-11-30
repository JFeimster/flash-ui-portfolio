import test from 'node:test';
import assert from 'node:assert/strict';
import {examplesFor,recommendThemes,relatedThemes,designDirection,themeSuggestionsForProject} from '../assets/js/theme-gallery-core.mjs';
test('examples require explicit canonical theme association',()=>{
 const rows=[{id:'a',title:'A',catalog:{designThemeIds:['dada-riot']},path:'/a/'},{id:'b',title:'B',catalog:{designThemeIds:[]},path:'/b/'}];
 assert.deepEqual(examplesFor('dada-riot',rows).map(x=>x.id),['a']);
});
test('theme recommendation reports matching source words',()=>{
 const result=recommendThemes('editorial collage',[{id:'a',name:'A',keywords:['collage'],bestFor:['Editorial projects']},{id:'b',name:'B',keywords:['minimal']}]);
 assert.deepEqual(result[0].matches,['collage','editorial']);
});
test('recommendations consider product type, audience, purpose, and interaction and remain explicitly inferred',()=>{
 const result=recommendThemes({productType:'financial dashboard',audience:'funding partners',purpose:'compare finance options',interaction:'filters and progress tracking'},[
  {id:'ledger',name:'Ledger',keywords:['fintech'],bestFor:['Financial tools'],components:['Progress bar'],layout:{principles:['Dashboard cards']}},
  {id:'zine',name:'Zine',keywords:['collage'],bestFor:['Editorial projects']}
 ]);
 assert.equal(result[0].theme.id,'ledger');assert.ok(result[0].reasons.length>=2);assert.match(result[0].evidence,/inferred/);
});
test('related directions and copyable design instructions use canonical theme fields',()=>{
 const theme={id:'a',name:'A',concept:'Clear fintech dashboard',keywords:['fintech'],bestFor:['Financial tools'],palette:{ink:'#111111'},layout:{principles:['Cards']},components:['Progress']};
 assert.equal(relatedThemes(theme,[theme,{id:'b',name:'B',keywords:['fintech']}])[0].theme.id,'b');
 assert.match(designDirection(theme,'credit builder'),/a coherent visual system/);
});
test('project theme suggestions separate an explicit variant association from inferred alternatives',()=>{
 const themes=[{id:'verified',name:'Verified'},{id:'inferred',name:'Fintech dashboard',keywords:['fintech'],bestFor:['Financial tools']}];
 const result=themeSuggestionsForProject({id:'family',catalog:{designThemeIds:[]},variants:[{id:'family--variant-2',designThemeIds:['verified']}]},{productType:'fintech dashboard'},themes);
 assert.equal(result[0].theme.id,'verified');assert.equal(result[0].verified,true);assert.equal(result[0].reasons[0].matches[0],'family--variant-2');
 assert.ok(result.some(item=>item.theme.id==='inferred'&&item.verified===false));
});
