'use strict';
// Classificação conservadora: ausência em uma pesquisa não prova inexistência de site.
const http=require('node:http'),https=require('node:https'),dns=require('node:dns').promises;
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const digits=s=>String(s||'').replace(/\D/g,'');
const hosts={
 social:'instagram.com instagr.am facebook.com fb.com fb.me tiktok.com linkedin.com youtube.com youtu.be',
 orders:'anota.ai ifood.com.br ifood.com goomer.com.br goomer.app cardapio.menu cardapio.digital menudino.com aiqfome.com rappi.com.br rappi.com',
 links:'linktr.ee beacons.ai bio.link taplink.cc taplink.at linkbio.co biolink.com.br',
 contact:'wa.me whatsapp.com',platform:'booksy.com trinks.com agendor.com.br doctoralia.com.br doctoralia.com',
 directory:'google.com google.com.br maps.app.goo.gl avaliacaoesbrasil.com avaliacoesbrasil.com guiafacil.com apontador.com.br telelistas.net econodata.com.br casadosdados.com.br cnpj.biz instagram.com.br reclameaqui.com.br mercadolivre.com.br shopee.com.br facebook.net',
 builder:'wixsite.com blogspot.com blogspot.com.br sites.google.com webnode.com webnode.com.br webnode.page godaddysites.com weebly.com jimdo.com jimdosite.com carrd.co ueniweb.com site123.me site123.com wordpress.com my.canva.site netlify.app vercel.app',
 retired:'business.site negocio.site'
};
function parsed(v){try{const u=new URL(/^https?:\/\//i.test(v||'')?v:'https://'+v);if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port||!u.hostname.includes('.')||u.hostname.endsWith('.')||!/[a-z]/i.test(u.hostname))return null;return u;}catch(_){return null;}}
function kind(v){const u=parsed(v);if(!u)return 'unknown';for(const k of ['builder','social','orders','links','contact','platform','directory','retired'])if(hosts[k].split(' ').some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))return k;return 'own';}
function igHandle(v){const u=parsed(v);if(!u||!['instagram.com','www.instagram.com','instagr.am','www.instagr.am'].includes(u.hostname))return '';const p=u.pathname.split('/').filter(Boolean);return p.length===1&&/^[a-zA-Z0-9_.]{1,30}$/.test(p[0])&&!/^(p|reel|reels|explore|stories|accounts|direct|about|tv)$/i.test(p[0])?p[0].toLowerCase():'';}
function identity(place,content){
 const n=norm(place.name),a=norm(place.address),t=norm(String(content||'').replace(/<[^>]*>/g,' '));
 const num=a.match(/\b\d{1,5}\b/)?.[0],street=a.split(/\b\d{1,5}\b/)[0].replace(/^(avenida|av|rua|r|alameda|rodovia)\s+/,'').trim();
 const p=digits(place.nationalPhone||place.intlPhone).slice(-10);
 return {name:!!n&&t.includes(n),location:!!(p.length>=10&&digits(content).includes(p)||num&&street.length>=5&&t.includes(street)&&new RegExp('\\b'+num+'\\b').test(t))};
}
function brandMatch(place,v){const compact=norm(v).replace(/ /g,'');const tokens=norm(place.name).split(' ').filter(x=>x.length>=4&&!['center','petshop','loja','ltda','shop','studio','clinica','empresa','servicos'].includes(x));return tokens.some(x=>compact.includes(x));}
function inspectResults(place,results){
 let related=false,ambiguous=false,socialFound=false;const sites=[],profiles=[];
 for(const r of results||[]){
  const u=parsed(r.url);if(!u)continue;
  const k=kind(u.href),e=identity(place,[r.title,r.description,...(Array.isArray(r.extra_snippets)?r.extra_snippets:[])].join(' '));
  const ig=igHandle(u.href);
  if(e.name&&e.location)related=true;
  if(k==='social'&&!ig&&e.name&&e.location) socialFound=true;
  if(ig&&(e.name||brandMatch(place,ig))){profiles.push({handle:ig,strong:e.name&&e.location});continue;}
  if(['own','builder'].includes(k)&&(e.name||brandMatch(place,u.hostname))){
   if(!sites.some(x=>x.url===u.href))sites.push({url:u.href,strong:e.name&&e.location});
   ambiguous=true;
  }
 }
 return {related,ambiguous,socialFound,sites:sites.sort((a,b)=>Number(b.strong)-Number(a.strong)).slice(0,2),profiles:profiles.sort((a,b)=>Number(b.strong)-Number(a.strong)).slice(0,2)};
}
// Pin a public IPv4 address for every hop; never follow private addresses or forward credentials.
function publicV4(ip){
 const m=String(ip).match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);if(!m)return false;
 const [a,b,c,d]=m.slice(1).map(Number);if([a,b,c,d].some(x=>x>255))return false;
 return a>0&&a<224&&a!==10&&a!==127&&!(a===100&&b>=64&&b<=127)&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&(b===0||b===168||b===88&&c===99))&&!(a===198&&(b===18||b===19||b===51&&c===100))&&!(a===203&&b===0&&c===113);
}
async function probe(v){
 const original=parsed(v);if(!original)return {state:'unknown'};
 let u=original;const deadline=Date.now()+6000;
 for(let hop=0;hop<3;hop++){
  const remaining=deadline-Date.now();if(remaining<=0)return {state:'unknown'};
  let ips;try{ips=await Promise.race([dns.lookup(u.hostname,{all:true,family:4}),new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('dns timeout')),Math.min(remaining,2000));t.unref();})]);}catch(e){return {state:e.code==='ENOTFOUND'?'dns_missing':'unknown'};}
  if(!ips.length||ips.some(x=>!publicV4(x.address)))return {state:'unknown'};
  let response;try{response=await new Promise((resolve,reject)=>{
   const transport=u.protocol==='https:'?https:http;const ip=ips[0].address;let done=false;
   const req=transport.request(u,{agent:false,family:4,autoSelectFamily:false,lookup:(_h,o,cb)=>o?.all?cb(null,[{address:ip,family:4}]):cb(null,ip,4),headers:{'User-Agent':'PortalProspectPRO/3.0','Accept':'text/html,application/xhtml+xml','Accept-Encoding':'identity'}},res=>{
    const status=res.statusCode||0,location=res.headers.location||'';let html='',bytes=0;
    const finish=()=>{if(done)return;done=true;clearTimeout(timer);resolve({status,location,html});};
    if(status<200||status>=300){finish();res.destroy();return;}
    res.on('data',chunk=>{bytes+=chunk.length;if(bytes<=350000)html+=chunk.toString('utf8');if(bytes>=350000){finish();res.destroy();}});
    res.on('end',finish);res.on('error',()=>{if(!done){done=true;clearTimeout(timer);reject(Error('response'));}});
   });
   const timer=setTimeout(()=>req.destroy(Error('timeout')),Math.max(1,deadline-Date.now()));
   req.on('error',e=>{clearTimeout(timer);if(!done){done=true;reject(e);}});req.end();
  });}catch(_){return {state:'unknown'};}
  if(response.status>=300&&response.status<400&&response.location){try{u=parsed(new URL(response.location,u).href);if(!u)return {state:'unknown'};}catch(_){return {state:'unknown'};}continue;}
  if(response.status>=200&&response.status<300)return {state:'online',url:u.href,html:response.html};
  if([404,410].includes(response.status)&&u.pathname==='/'&&u.hostname===original.hostname)return {state:'missing',url:u.href};
  return {state:'unknown',url:u.href};
 }
 return {state:'unknown'};
}
async function cross(place,deps){
 const initial=place.website||'',initialKind=kind(initial),socials={};let web='not_needed',meta='not_needed',checked='not_checked',candidate=null;
 const make=(status,url,source,extra={})=>({status,url:url||'',source,web,meta,checked,socials,at:Date.now(),...extra});
 const own=k=>['own','builder'].includes(k);
 if(own(initialKind)){
  const p=await deps.probe(initial);checked=p.state;
  if(p.state==='online'&&own(kind(p.url)))return make(initialKind,initial,'Google Places',{availability:'online'});
  if(['missing','dns_missing'].includes(p.state)){const p2=await deps.probe(initial);if(p2.state===p.state)return make('offline',initial,'Google Places',{availability:'offline'});}
  if(p.state!=='online'||own(kind(p.url)))return make(initialKind,initial,'Google Places',{availability:'unknown'});
  // A redirect to a social page is not proof of a working own site.
  if(igHandle(p.url))socials.instagram='https://www.instagram.com/'+igHandle(p.url)+'/';
 }
 const search=await deps.web(place);web=search.status;const found=inspectResults(place,search.results||[]);
 const googleHandle=igHandle(initial);const handles=[...(googleHandle?[{handle:googleHandle,strong:true}]:[]),...found.profiles].filter((x,i,a)=>a.findIndex(y=>y.handle===x.handle)===i).slice(0,2);
 for(const h of handles){
  if(!deps.meta){meta='not_connected';break;}
  try{
   const prof=await deps.meta(h.handle);meta='ok';
   const proof=identity(place,[prof.name,prof.bio].join(' '));
   if(!(h.strong||proof.name&&proof.location)) {meta='identity_uncertain';continue;}
   socials.instagram='https://www.instagram.com/'+h.handle+'/';
   if(own(kind(prof.website))){
    const p=await deps.probe(prof.website);checked=p.state;
    if(p.state==='online'&&own(kind(p.url)))return make(kind(prof.website),parsed(prof.website).href,'Meta / Instagram',{availability:'online'});
    candidate=parsed(prof.website)?.href||null;
   }else if(prof.website&&['links','orders','platform'].includes(kind(prof.website)))candidate=parsed(prof.website)?.href||null;
  }catch(_){meta='unavailable';}
 }
 for(const site of found.sites){
  const p=await deps.probe(site.url);checked=p.state;const proof=identity(place,p.html);
  if(p.state==='online'&&own(kind(p.url))&&proof.name&&proof.location)return make(kind(p.url),p.url,'Site verificado diretamente',{availability:'online'});
  candidate=candidate||site.url;
 }
 if(candidate||found.ambiguous||web!=='ok'||['unavailable','identity_uncertain','not_connected'].includes(meta)||handles.length&&!socials.instagram)return make('unknown',initial,'Verificação incompleta',{candidate});
 if(!found.related&&!socials.instagram&&!initial)return make('unknown','','Evidências insuficientes');
 if(initialKind==='social'||socials.instagram||found.socialFound)return make('social',initial||socials.instagram,'Pesquisa cruzada');
 if(['orders','links','contact','platform'].includes(initialKind))return make(initialKind,initial,'Pesquisa cruzada');
 if(own(initialKind))return make('unknown',initial,'Redirecionamento não confirmado');
 return make('none','','Nenhum site localizado na pesquisa');
}
module.exports={kind,identity,inspectResults,igHandle,publicV4,probe,cross};
