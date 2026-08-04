import assert from 'node:assert/strict';
import {onRequestPost} from '../functions/api/lead.js';
const origin='https://panneau-solaire-du-var.fr';
const payload={
  city:'Toulon',postalCode:'83000',ownership:'Propriétaire occupant',propertyType:'Maison individuelle',projectTiming:'Dans les 3 mois',
  project:'Panneaux photovoltaïques',roofType:'Tuiles canal',roofSurface:'35 à 55 m²',orientation:'Sud',
  billRange:'180 à 300 €',dayPresence:'Souvent présent',priority:'Réduire la facture',uses:'Piscine, Climatisation',
  fullName:'Test Contrat',email:'test@example.com',phone:'0612345678',consent:true,
  consent_timestamp:'2026-08-04T00:00:00.000Z',pageUrl:'https://panneau-solaire-du-var.fr/devis',
  idempotencyKey:'12345678-1234-1234-1234-123456789abc',website:''
};
const req=(body,headers={})=>new Request('https://x/api/lead',{method:'POST',headers:{origin,'content-type':'application/json','cf-connecting-ip':'198.51.100.10',...headers},body:typeof body==='string'?body:JSON.stringify(body)});
const base={LEAD_RATE_SERVICE:{fetch:async()=>new Response('OK')},SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'secret'};

let response=await onRequestPost({request:new Request('https://x/api/lead',{method:'POST',body:'{}'}),env:base});
assert.equal(response.status,403,'origin absent');
response=await onRequestPost({request:req('null'),env:base});
assert.equal(response.status,400,'corps null');
response=await onRequestPost({request:req({...payload,city:'Marseille',postalCode:'13001'}),env:base});
assert.equal(response.status,400,'territoire hors Var');
for(const field of ['fullName','ownership','propertyType','projectTiming','project','roofType','roofSurface','billRange','dayPresence','orientation','priority']){
  response=await onRequestPost({request:req({...payload,[field]:''}),env:base});
  assert.equal(response.status,400,`${field} requis côté serveur`);
}
response=await onRequestPost({request:req({...payload,uses:'x'.repeat(17000)}),env:base});
assert.equal(response.status,413,'corps borné');
response=await onRequestPost({request:req(payload),env:{...base,LEAD_RATE_SERVICE:null}});
assert.equal(response.status,503,'rate limiter fail-closed');

const oldFetch=global.fetch;
let storedRecord;
global.fetch=async (url,options)=>{
  if(String(url).includes('/rest/v1/rank_rent_leads')){
    storedRecord=JSON.parse(options.body);
    return new Response(JSON.stringify([{id:storedRecord.id}]),{status:201,headers:{'content-type':'application/json'}});
  }
  return new Response('unexpected',{status:500});
};
response=await onRequestPost({request:req(payload),env:base});
assert.equal(response.status,200);
const result=await response.json();
assert.equal(result.duplicate,false);
assert.equal(result.distributed,false);
assert.equal(storedRecord.nom,'Test Contrat');
const description=JSON.parse(storedRecord.description);
assert.equal(description.ownership,payload.ownership);
assert.equal(description.project,payload.project);
assert.equal(description.roofType,payload.roofType);
assert.equal(description.uses,payload.uses);
assert.equal(description.consent,true);
assert.equal(description.consentAt,payload.consent_timestamp);
assert.equal(description.consentIp,'198.51.100.10');
assert.equal(description.consentUrl,payload.pageUrl);
assert.equal(description.consentText,'J’accepte d’être contacté(e) par téléphone par ViteUnDevis.com et ses partenaires afin de qualifier ma demande de devis.');
assert.deepEqual(storedRecord.vud_response.consent,{date:payload.consent_timestamp,ip:'198.51.100.10',text:description.consentText,url:payload.pageUrl});
global.fetch=oldFetch;
console.log('lead V2 validation, qualification storage and fail-closed contracts ok');
