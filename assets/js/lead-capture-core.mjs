// Versioned browser-local lead-event boundary. No network delivery is attempted here.
export const LEAD_EVENT_SCHEMA='flash-ui-lead-event/v1';
export const LEAD_EVENT_STORAGE_KEY='flash-ui-lead-events/v1';
const clean=(value,max=240)=>String(value??'').trim().slice(0,max);
const idValue=(value,label)=>{const result=clean(value,120);if(!result||!/^[a-z0-9][a-z0-9_.:/-]*$/i.test(result))throw Error(`${label} is required and must use a safe identifier.`);return result};
const email=value=>{const result=clean(value,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result))throw Error('Enter a valid email address.');return result};
export function createLeadEvent(input={}, {now=new Date().toISOString(),id=`lead-${crypto.randomUUID?.()||Math.random().toString(36).slice(2)}`}={}){
 if(input.consent!==true)throw Error('Consent is required before a local test submission.');
 const event={schema:LEAD_EVENT_SCHEMA,id:clean(id,120),timestamp:new Date(now).toISOString(),sourceAssetId:idValue(input.sourceAssetId,'Source asset'),widgetId:idValue(input.widgetId,'Widget'),destinationIntegrationId:idValue(input.destinationIntegrationId||'browser-local-demo-v1','Destination integration'),consent:true,disclosureVersion:idValue(input.disclosureVersion||'v1','Disclosure version'),data:{name:clean(input.name,80),email:email(input.email)},attribution:{campaign:clean(input.campaign,120),partner:clean(input.partner,120),source:clean(input.source,120),medium:clean(input.medium,120),content:clean(input.content,120),term:clean(input.term,120)}};
 if(!event.id)throw Error('A submission identifier is required.');
 event.dedupeKey=[event.sourceAssetId,event.widgetId,event.destinationIntegrationId,event.data.email,event.attribution.campaign,event.attribution.partner].join('|').toLowerCase();
 return event;
}
export function readLocalLeadEvents(storage=globalThis.localStorage){try{const value=JSON.parse(storage.getItem(LEAD_EVENT_STORAGE_KEY)||'[]');return Array.isArray(value)?value.filter(x=>x?.schema===LEAD_EVENT_SCHEMA).slice(-100):[]}catch{return []}}
export function submitLocalLeadEvent(event,storage=globalThis.localStorage){
 if(event.destinationIntegrationId!=='browser-local-demo-v1')throw Error('This widget has no verified delivery adapter. Use local demonstration mode or configure an approved server-side adapter.');
 const events=readLocalLeadEvents(storage);if(events.some(item=>item.dedupeKey===event.dedupeKey))return {accepted:false,duplicate:true,status:'local-demo-duplicate',event};
 storage.setItem(LEAD_EVENT_STORAGE_KEY,JSON.stringify([...events,event].slice(-100)));return {accepted:true,duplicate:false,status:'local-demo-recorded-not-delivered',event};
}
