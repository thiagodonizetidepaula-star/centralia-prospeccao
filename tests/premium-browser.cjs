const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const TPL=require('../templates.js');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
 const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror', e=>errors.push(e.message));
 await page.route('**/*',async route=>{
 const url=route.request().url();
 if(url.includes('/fixture/'))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="650"><rect width="100%" height="100%" fill="#455466"/><circle cx="500" cy="325" r="210" fill="#b99e77"/></svg>'});
 if(url.includes('maps.google')||url.includes('fonts.googleapis')||url.includes('fonts.gstatic'))return route.fulfill({status:200,body:''});
 return route.abort();
 });
 fs.mkdirSync('screenshots',{recursive:true});
 const lead={name:'Pizzaria Demonstração',city:'Mauá',category:'Pizzaria',website:'https://pedido.anota.ai/loja/demo',wa:'5511999999999',instagram:'https://instagram.com/',brand:{logo:'https://fixture.test/fixture/logo.svg',services:['Pizza','Entrega'],igReels:[{permalink:'https://instagram.com/reel/demo/'}]},details:{photos:Array.from({length:9},(_,i)=>'https://fixture.test/fixture/'+i+'.svg')},models:[1,2,3,4,5,6]};
 for(const w of [390,768,1366]){
 await page.setViewportSize({width:w,height:900});
 for(let n=1;n<=6;n++){
  errors.length=0;
  await page.setContent(TPL.render(lead,n),{waitUntil:'domcontentloaded'});
  await page.waitForTimeout(100);
  assert.equal(await page.locator('a').filter({hasText:/^Instagram$/}).count(),0);
  assert.equal(await page.locator('iframe[src*="instagram"]').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'overflow model '+n+' at '+w);
  if(n===6)assert.notEqual(await page.locator('nav').evaluate(x=>getComputedStyle(x).position),'fixed');
  const g=page.locator('.pc-gallery').first();
  if(await g.count()){
    await g.scrollIntoViewIfNeeded();
    await g.locator('[data-next]').click();
    assert.match(await g.locator('.pc-count').innerText(),/^02/);
    await g.locator('[data-prev]').click();
    assert.match(await g.locator('.pc-count').innerText(),/^01/);
  }
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:'screenshots/'+n+'-'+w+'.png',animations:'disabled'});
  assert.deepEqual(errors,[],'runtime errors');
 }
 }
 console.log('18 renderizações em Chromium verificadas');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
