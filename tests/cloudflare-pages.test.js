'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const C=require('../cloudflare-pages'),T=require('../templates');
const account='a'.repeat(32),token='b'.repeat(40),marker='c'.repeat(64),origin='https://centralia-prospect-pro.onrender.com';
const owned={name:'pp-test-123',id:'id-123',subdomain:'pp-test-123.pages.dev',account};
const result=(x,status=200)=>({status,ok:status===200,json:async()=>({success:status===200,result:x}),text:async()=>String(x)});
test('credential encryption and token comparison',()=>{const s=C.seal('secret',{account,token});assert(!s.includes(token));assert.deepEqual(C.unseal('secret',s),{account,token});assert.throws(()=>C.unseal('wrong',s));assert(C.sameToken(marker,marker));assert(!C.sameToken(marker,'d'.repeat(64)));});
test('chooser handles imported sites and generated models',()=>{
  const html='<html><head></head><body><img src="/m/aaaaaaaaaaaaaaaaaaaaaaaa.jpg"></body></html>';
  for(const lead of [{slug:'teste',name:'Teste',siteFiles:[{html},{html}]},{slug:'teste',name:'Teste',category:'Pet shop',types:['pet_store'],models:[1],city:'Mauá'}]){
    const f=C.build(lead,{},T,x=>x,origin,marker);
    assert(f.files['index.html'].includes("confirm('Recusar"));assert(f.files['index.html'].includes(origin+'/api/cf/event'));assert(f.files['1/index.html'].includes(marker));if(lead.siteFiles)assert(f.files['1/index.html'].includes(origin+'/m/'));
    for(const m of f.files['index.html'].matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi))new Function(m[1]);
  }
});
test('refuses deletion of foreign ID, Git-connected and custom-domain projects',async()=>{
  for(const change of [{id:'other'},{source:{type:'github'}},{domains:['example.com']}]){
    const calls=[],api=C.client({account,token,fetcher:async(u,o)=>{calls.push(o.method);return result({...owned,...change})}});
    await assert.rejects(api.remove(owned));assert.deepEqual(calls,['GET']);
  }
});
test('owned project only, then verify removal',async()=>{
  const calls=[];let gone=false;
  const api=C.client({account,token,wait:async()=>{},fetcher:async(u,o)=>{calls.push(o.method);if(o.method==='DELETE'){gone=true;return result(null);}return gone?result(null,404):result(owned);}});
  assert(await api.remove(owned));assert(await api.isGone(owned));assert.deepEqual(calls,['GET','DELETE','GET']);
});
test('direct upload manifest and public verification using mock API',async()=>{
  let manifest,uploads=0,checked=0;
  const api=C.client({account,token,wait:async()=>{},hashFn:async v=>crypto.createHash('sha256').update(v).digest('hex'),fetcher:async(u,o)=>{
    if(u.endsWith('/upload-token'))return result({jwt:'test'});
    if(u.endsWith('/check-missing'))return result(JSON.parse(o.body).hashes);
    if(u.endsWith('/assets/upload')){uploads++;return result(null);}
    if(u.endsWith('/upsert-hashes'))return result(null);
    if(u.endsWith('/deployments')){manifest=JSON.parse(o.body.get('manifest'));return result({id:'d'});}
    if(u.endsWith('/deployments/d'))return result({latest_stage:{name:'deploy',status:'success'}});
    if(u.startsWith('https://'+owned.subdomain+'/')){checked++;return result('<meta name="prospecta-publication" content="'+marker+'">');}
    throw Error('unexpected request');
  }});
  const d=await api.deploy(owned,{'index.html':'a','1/index.html':'b','robots.txt':'x'},marker);
  assert.equal(d.url,'https://'+owned.subdomain+'/');assert.equal(uploads,3);assert.equal(checked,2);assert.equal(Object.keys(manifest).length,3);
});

test('Pages listing respects maximum 10 per page and counts all pages',async()=>{
  const seen=[];
  const api=C.client({account,token,fetcher:async(u,o)=>{
    const url=new URL(u),page=Number(url.searchParams.get('page'));
    assert.equal(url.searchParams.get('per_page'),'10');assert.equal(o.method,'GET');
    seen.push(page);
    return result(Array.from({length:page<=2?10:3},()=>({})));
  }});
  assert.equal(await api.count(),23);assert.deepEqual(seen,[1,2,3]);
});
test('Pages limit blocks further publishing at 90 projects',async()=>{
  let calls=0;const api=C.client({account,token,fetcher:async()=>{calls++;return result(Array.from({length:10},()=>({})));}});
  assert.equal(await api.count(),90);assert.equal(calls,9);
});
