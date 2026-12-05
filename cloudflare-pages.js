'use strict';
const crypto=require('node:crypto'),{extname}=require('node:path');
const LIMIT=90, MONTH_LIMIT=200, NAME=/^pp-[a-z0-9][a-z0-9-]{0,39}$/, HOST=/^[a-z0-9][a-z0-9-]*\.pages\.dev$/;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function fail(msg,status=503){const e=Error(msg);e.status=status;throw e;}
function valid(account,token){return /^[a-f0-9]{32}$/i.test(account)&&/^[A-Za-z0-9_-]{20,200}$/.test(token);}
function nameOf(name){return 'pp-'+(String(name||'empresa').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,22)||'empresa')+'-'+crypto.randomBytes(5).toString('hex');}
function seal(secret,credentials){
  const iv=crypto.randomBytes(12),key=crypto.createHash('sha256').update('prospecta-pages-v1:'+secret).digest();
  const c=crypto.createCipheriv('aes-256-gcm',key,iv),buf=Buffer.concat([c.update(JSON.stringify(credentials),'utf8'),c.final()]);
  return [iv,c.getAuthTag(),buf].map(x=>x.toString('base64')).join('.');
}
function unseal(secret,s){
  const [iv,tag,buf]=String(s).split('.').map(x=>Buffer.from(x,'base64'));
  const d=crypto.createDecipheriv('aes-256-gcm',crypto.createHash('sha256').update('prospecta-pages-v1:'+secret).digest(),iv);d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(buf),d.final()]).toString('utf8'));
}
function sameToken(a,b){return typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));}
function assets(html,origin){
  return html.replace(/(["'\s(])(\/(?:m\/[a-f0-9]{24}\.(?:jpg|png|webp)|api\/(?:photo|img)(?=[?&"' )])|art\/[a-z_]+\/\d+\.svg))/gi,(_,a,b)=>a+origin+b);
}
function mark(html,token){
  const tag='<meta name="prospecta-publication" content="'+token+'">';
  return /<\/head>/i.test(html)?html.replace(/<\/head>/i,tag+'</head>'):tag+html;
}
function wire(html,origin,slug,token){
  const pick="navigator.sendBeacon('/api/pick',new Blob([JSON.stringify({slug:slug,n:+a.dataset.n})],{type:'application/json'}))";
  const decline="navigator.sendBeacon('/api/decline',new Blob([JSON.stringify({slug:slug})],{type:'application/json'}))";
  const anchor='var slug='+JSON.stringify(slug)+',';
  if(!html.includes(pick)||!html.includes(decline)||!html.includes(anchor))fail('O seletor de modelos mudou; publicação interrompida.');
  const endpoint=JSON.stringify(origin+'/api/cf/event'),auth=JSON.stringify(token);
  const send="var ppSend=function(type,n){return fetch("+endpoint+",{method:'POST',body:JSON.stringify({slug:slug,token:"+auth+",type:type,n:n}),headers:{'Content-Type':'text/plain'},keepalive:true}).then(function(r){if(!r.ok)throw Error('Falha no registro');return r.json()})};";
  html=html.replace(anchor,send+anchor).replace(pick,"ppSend('pick',+a.dataset.n).catch(function(){})");
  const old="if(db)db.addEventListener('click',function(){try{if(slug&&navigator.sendBeacon)"+decline+"}catch(e){}db.hidden=true;";
  if(!html.includes(old))fail('O botão de recusa mudou; publicação interrompida.');
  html=html.replace(old,"if(db)db.addEventListener('click',async function(){if(!confirm('Recusar esta proposta e retirar seus modelos do ar?'))return;db.disabled=true;try{await ppSend('decline',0)}catch(e){db.disabled=false;alert('Não foi possível confirmar a recusa. Tente novamente.');return;}db.hidden=true;");
  const view="<script>(function(){if(self!==top||new URLSearchParams(location.search).has('preview'))return;fetch("+endpoint+",{method:'POST',body:JSON.stringify({slug:"+JSON.stringify(slug)+",token:"+auth+",type:'view'}),headers:{'Content-Type':'text/plain'},keepalive:true}).catch(function(){})})();</script>";
  return html.replace(/<\/body>/i,view+'</body>');
}
function build(lead,seller,TPL,backBar,origin,token){
  const custom=Array.isArray(lead.siteFiles)&&lead.siteFiles.length?lead.siteFiles:lead.siteHtml?[{html:lead.siteHtml,name:lead.siteFileName}]:null;
  const models=custom?custom.map((_,i)=>i+1):TPL.modelsOf(lead);
  if(!models.length||models.length>12||models.some(n=>!Number.isInteger(n)||n<1||n>999))fail('Modelos inválidos.',400);
  const root=custom?TPL.customChooser(lead,custom,seller):TPL.chooser(lead,seller);
  const files={'index.html':mark(assets(wire(root,origin,lead.slug,token),origin),token)};
  for(const [i,n] of models.entries()){
    const html=custom?String(custom[i].html||''):TPL.render(lead,n);
    if(!html.trim()||Buffer.byteLength(html)>15*1024*1024)fail('Modelo vazio ou maior que 15 MB.',400);
    files[n+'/index.html']=mark(assets(backBar(html,'/',i+1,models.length),origin),token);
  }
  files['robots.txt']='User-agent: *\nDisallow: /\n';
  files['404.html']='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Prévia não encontrada</title><h1>Prévia não encontrada</h1></html>';
  return {files,models};
}
function client({account,token,fetcher=globalThis.fetch,hashFn=null,wait=sleep}){
  if(!valid(account,token))fail('Credenciais Cloudflare inválidas.',400);
  const base='/accounts/'+account+'/pages/projects';
  const route=name=>{if(!NAME.test(name))fail('Projeto não gerenciado pelo Prospecta.',409);return base+'/'+name;};
  async function call(path,{method='GET',data,form,auth=token,missing=false}={}){
    let r;try{r=await fetcher('https://api.cloudflare.com/client/v4'+path,{method,headers:{Authorization:'Bearer '+auth,...(data===undefined?{}:{'Content-Type':'application/json'})},body:form||(data===undefined?undefined:JSON.stringify(data)),signal:AbortSignal.timeout(18000),redirect:'error'});}catch(_){fail('Cloudflare indisponível ou tempo limite atingido.');}
    if(missing&&r.status===404)return null;
    const j=await r.json().catch(()=>null);
    if(!r.ok||!j||j.success!==true){const ids=Array.isArray(j?.errors)?j.errors.map(e=>String(e?.code||'')).filter(x=>/^\d{3,8}$/.test(x)).slice(0,5):[];fail('Cloudflare recusou a operação (HTTP '+r.status+(ids.length?' · códigos '+ids.join(', '):'')+'). '+(r.status===401||r.status===403?'Confira token, permissão Pages: Edit e conta autorizada.':r.status===400?'Confira Account ID e parâmetros da API.':'Verifique permissões e limites.'),r.status===429?429:503);}
    return j;
  }
  async function count(){
    let total=0;
    for(let page=1;page<=12;page++){
      const j=await call(base+'?page='+page+'&per_page=10');
      if(!Array.isArray(j.result))fail('Não foi possível confirmar a cota.');
      total+=j.result.length;const info=j.result_info||{};
      if(Number.isInteger(info.total_count)&&info.total_count>=total)return info.total_count;
      if(!j.result.length||total>=LIMIT||j.result.length<(info.per_page||10))return total;
    }
    fail('Não foi possível confirmar o total de projetos.');
  }
  async function create(name){
    route(name);const p=(await call(base,{method:'POST',data:{name,production_branch:'main'}})).result||{};
    if(p.name!==name||!p.id||!HOST.test(p.subdomain||''))fail('Cloudflare não confirmou a identidade do projeto.');
    return {name:p.name,id:p.id,subdomain:p.subdomain,account};
  }
  async function remove(owned){
    if(!owned||owned.account!==account||!owned.id)fail('Identidade do projeto não confirmada.',409);
    const path=route(owned.name),j=await call(path,{missing:true});if(!j)return true;
    const p=j.result||{};
    if(p.id!==owned.id||p.name!==owned.name||p.subdomain!==owned.subdomain||p.source||(p.domains||[]).some(d=>d!==p.subdomain))fail('Projeto não corresponde à prévia gerenciada ou tem domínio externo. Exclusão bloqueada.',409);
    await call(path,{method:'DELETE'});return true;
  }
  async function deploy(owned,files,marker){
    if(!owned||owned.account!==account||!owned.id||!HOST.test(owned.subdomain))fail('Identidade de hospedagem não confirmada.');
    const path=route(owned.name),jwt=(await call(path+'/upload-token')).result?.jwt;if(!jwt)fail('Envio dos arquivos não autorizado.');
    const hash=hashFn||require('hash-wasm').blake3,manifest={},items=new Map();
    for(const [n,raw] of Object.entries(files)){
      if(!/^(?:\d{1,3}\/)?(?:index\.html|404\.html|robots\.txt)$/.test(n))fail('Nome de arquivo inválido.');
      const value=Buffer.from(raw).toString('base64'),key=(await hash(value+extname(n).slice(1))).slice(0,32);
      if(!/^[a-f0-9]{32}$/.test(key))fail('Hash inválido.');
      manifest['/'+n]=key;items.set(key,{key,value,metadata:{contentType:n.endsWith('.html')?'text/html; charset=utf-8':'text/plain; charset=utf-8'},base64:true});
    }
    const hashes=[...items.keys()],missing=(await call('/pages/assets/check-missing',{method:'POST',auth:jwt,data:{hashes}})).result;
    if(!Array.isArray(missing)||missing.some(k=>!items.has(k)))fail('Cloudflare não confirmou os arquivos faltantes.');
    for(const k of missing)await call('/pages/assets/upload',{method:'POST',auth:jwt,data:[items.get(k)]});
    await call('/pages/assets/upsert-hashes',{method:'POST',auth:jwt,data:{hashes}});
    const form=new FormData();form.set('branch','main');form.set('manifest',JSON.stringify(manifest));
    form.set('_headers',new Blob(['/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  Referrer-Policy: strict-origin-when-cross-origin\n'],{type:'text/plain'}),'_headers');
    const dep=(await call(path+'/deployments',{method:'POST',form})).result;if(!dep?.id)fail('Deploy não confirmado.');
    const url='https://'+owned.subdomain+'/';
    for(let i=0;i<10;i++){
      const d=(await call(path+'/deployments/'+encodeURIComponent(dep.id))).result,stage=d?.latest_stage;
      if(['failure','canceled'].includes(stage?.status))fail('Falha na publicação Cloudflare.');
      if(stage?.name==='deploy'&&stage.status==='success'){
        let all=true;
        for(const n of Object.keys(files).filter(x=>x.endsWith('index.html'))){
          try{const r=await fetcher(url+n.replace(/index\.html$/,'')+'?ppcheck='+marker.slice(0,12),{signal:AbortSignal.timeout(8000),redirect:'error',headers:{'User-Agent':'ProspectaVerifier/1.0'}});if(!r.ok||!(await r.text()).includes('name="prospecta-publication" content="'+marker+'"')){all=false;break;}}catch(_){all=false;break;}
        }
        if(all)return {url,deploymentId:dep.id};
      }
      await wait(2000);
    }
    fail('A abertura de todos os modelos ainda não foi confirmada. Nenhum link foi liberado.');
  }
  async function isGone(owned){
    if(!owned||owned.account!==account||!owned.id)fail('Identidade do projeto não confirmada.',409);
    for(let i=0;i<5;i++){const j=await call(route(owned.name),{missing:true});if(!j)return true;await wait(1000);}
    return false;
  }
  return {count,create,remove,deploy,isGone};
}
module.exports={LIMIT,MONTH_LIMIT,valid,seal,unseal,nameOf,sameToken,build,client};
