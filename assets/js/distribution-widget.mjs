import {config as calculators} from './business-calculator-config.mjs';
import {createLeadEvent,submitLocalLeadEvent} from './lead-capture-core.mjs';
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
 if(c.captureMode==='local-demo'){
  const capture=node('form'),heading=node('h2','Optional local consent test'),explain=node('p','This demonstration stores a test submission only in this browser. It does not send information to a CRM, form provider, webhook, partner or attribution service.'),name=node('input'),mail=node('input'),consent=document.createElement('input'),submit=node('button','Save local test submission'),captureStatus=node('p');
  name.name='name';name.id='lead-capture-name';name.placeholder='Name';name.autocomplete='name';mail.name='email';mail.id='lead-capture-email';mail.type='email';mail.placeholder='Email';mail.autocomplete='email';consent.type='checkbox';consent.name='consent';const nameLabel=node('label','Name');nameLabel.htmlFor=name.id;const mailLabel=node('label','Email');mailLabel.htmlFor=mail.id;const consentLabel=node('label',' I consent to this browser-local demonstration and have read the disclosure.');consentLabel.prepend(consent);submit.type='submit';capture.append(heading,explain,nameLabel,name,mailLabel,mail,consentLabel,submit,captureStatus);
  capture.addEventListener('submit',event=>{event.preventDefault();try{const lead=createLeadEvent({name:name.value,email:mail.value,consent:consent.checked,sourceAssetId:(c.asset||location.pathname||'embed-calculator').replace(/^\/+/,''),widgetId:c.widget,destinationIntegrationId:'browser-local-demo-v1',disclosureVersion:c.disclosureVersion,campaign:c.campaign,partner:c.partner,source:c.source,medium:c.medium,content:c.content,term:c.term});const result=submitLocalLeadEvent(lead);captureStatus.textContent=result.duplicate?'That local test submission is already recorded. Nothing was sent.':'Local test submission recorded in this browser. Nothing was sent.';}catch(error){captureStatus.textContent=error.message;}});root.append(capture);
 }
 let destination=safeLink(c.cta);if(destination){const url=new URL(destination);const a=node('a',c.ctaLabel||'Explore next steps');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.className='cta';root.append(a);}else root.append(node('p','CTA destination not configured.'));
 calculate();
}catch(error){root.textContent=error.message;}
