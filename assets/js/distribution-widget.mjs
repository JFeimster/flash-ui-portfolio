import {config as calculators} from './business-calculator-config.mjs';
const root=document.getElementById('widget');
const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
const safeLink=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
try{
 const raw=document.getElementById('widget-config')?.textContent||new URLSearchParams(location.search).get('config')||'{}';
 if(raw.length>60000)throw Error('Configuration too large.');
 const c=JSON.parse(raw),setup=['loan','runway','workingCapital'].includes(c.widget)?calculators[c.widget]:null;
 if(!setup)throw Error('Select a supported calculator in the distribution workspace.');
 document.documentElement.dataset.appearance=c.appearance==='light'?'light':'dark';
 if(/^#[a-f\d]{6}$/i.test(c.color))document.documentElement.style.setProperty('--accent',c.color);
 root.style.maxWidth=Math.min(1200,Math.max(320,Number(c.width)||760))+'px';
 root.dataset.density=c.density==='compact'?'compact':'comfortable';
 if(c.logo&&safeLink(c.logo)){const logo=node('img');logo.src=safeLink(c.logo);logo.alt=c.brand||'Brand logo';logo.referrerPolicy='no-referrer';logo.className='logo';root.append(logo);}
 root.append(node('p',c.brand||'Flash UI calculator'),node('h1',c.heading||c.title||'Scenario calculator'),node('p',c.copy||'Explore an illustrative scenario.'));
 const form=node('form'),fields=node('div');fields.className='fields';
 for(const [key,label,value,min,max,step] of setup.fields){const wrap=node('label',label),input=node('input');Object.assign(input,{type:'number',name:key,value,min,max,step,required:true});wrap.append(input);fields.append(wrap);}
 const submit=node('button','Calculate'),reset=node('button','Reset');submit.type='submit';reset.type='button';form.append(fields,submit,reset);
 const status=node('p'),results=node('div'),assumptions=node('p');status.setAttribute('role','status');results.className='results';results.id='results';assumptions.className='muted';
 function calculate(event){event?.preventDefault();results.replaceChildren();try{if(!form.checkValidity()){form.reportValidity();return;}const values=Object.fromEntries(new FormData(form)),result=setup.calc(values);for(const [label,value] of setup.outputs(result)){const metric=node('div');metric.append(node('span',label),node('strong',value));results.append(metric);}assumptions.textContent=result.assumptions;status.textContent='Calculated locally. Inputs are not transmitted or saved.';}catch(error){status.textContent=error.message;assumptions.textContent='';}}
 form.addEventListener('submit',calculate);reset.addEventListener('click',()=>{form.reset();for(const [key,,value] of setup.fields)form.elements.namedItem(key).value=value;calculate();});root.append(form,status,results,assumptions);
 root.append(node('p','Illustrative estimate only. Not financial advice, approval, eligibility or an offer.'));
 if(c.disclosure)root.append(node('p',c.disclosure));
 let destination=safeLink(c.cta);if(destination){const url=new URL(destination);const a=node('a',c.ctaLabel||'Explore next steps');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.className='cta';root.append(a);}else root.append(node('p','CTA destination not configured.'));
 calculate();
}catch(error){root.textContent=error.message;}
