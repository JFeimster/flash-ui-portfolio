import {config} from './business-calculator-config.mjs';
const $=id=>document.getElementById(id);
const metric=(name,value)=>{const e=document.createElement('div');e.className='metric';const n=document.createElement('span');n.className='name';n.textContent=name;const strong=document.createElement('strong');strong.textContent=value;e.append(n,strong);return e};
const tool=document.body.dataset.tool;const setup=config[tool];if(!setup)throw Error('Unknown calculator');
const form=$('calculatorForm');for(const [key,label,defaultValue,min,max,step] of setup.fields){const wrap=document.createElement('label');wrap.textContent=label;const field=document.createElement('input');field.className='calc-input';field.type='number';field.name=key;field.id=key;field.value=defaultValue;field.min=min;field.max=max;field.step=step;field.required=true;wrap.append(field);$('fieldsPlaceholder').append(wrap)}
function calculate(event){if(event)event.preventDefault();const status=$('resultStatus');const area=$('results');area.replaceChildren();status.textContent='';status.className='note';
 try{if(!form.checkValidity()){form.reportValidity();throw Error('Correct the highlighted input fields.')}
  const data=Object.fromEntries(setup.fields.map(([key])=>[key,$(key).value]));
  const result=setup.calc(data);
  for(const [name,value] of setup.outputs(result))area.append(metric(name,value));
  $('assumptions').textContent=result.assumptions;
  if(tool==='runway'){const note=document.createElement('p');note.className='note';note.textContent=result.runwayMonths!==null&&result.runwayMonths<Number(data.months)?'Projected cash depletion occurs within the modeled period. Negative ending balances indicate an unmet cash need, not an available overdraft.':'Projection assumes the same net monthly cash flow throughout.';$('assumptions').append(document.createTextNode(' '+note.textContent))}
  status.textContent='Scenario calculated locally. Nothing was transmitted or saved.';
 }catch(e){status.textContent=e.message;status.className='error';$('assumptions').textContent=''}}
form.addEventListener('submit',calculate);
$('reset').addEventListener('click',()=>{for(const [key,,defaultValue] of setup.fields)$(key).value=defaultValue;calculate()});
calculate();
