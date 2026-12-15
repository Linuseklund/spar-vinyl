const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}}), errors=[];
 p.setDefaultTimeout(4000);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,250))});
 const html=fs.readFileSync('index.html','utf8');
 await p.route('**/*',r=>r.request().url()==='https://localhost/rack.js'?r.fulfill({path:'rack.js'}):r.request().url()==='https://localhost/rack.css'?r.fulfill({path:'rack.css'}):r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort());
 await p.goto('https://localhost/');
 await p.waitForSelector('#edit',{state:'attached'});
 const size=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(200);console.log(width,await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('#count').textContent]))};
 await p.tap('[data-mode=spines]');
 await p.tap('#turnRecord');
 assert.equal(await p.evaluate(()=>side),'back');
 await p.tap('#turnRecord');
 await p.tap('[data-mode=covers]');
 await p.locator('.selected').press('Home');
 await p.waitForTimeout(500);
 const bounds=await p.locator('#shelf').boundingBox();
 const touch=await p.context().newCDPSession(p);
 const swipe=(type,x)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:bounds.y+bounds.height/2}]:[]});
 await swipe('touchStart',250);
 for(let x=230;x>=100;x-=10)await swipe('touchMove',x);
 await swipe('touchEnd');
 await p.waitForFunction(()=>rackCenter>=1&&!frame&&rackList[rackCenter]?.id===selected);
 assert.equal(await p.evaluate(()=>side),'front');
 await size(844,390);
 await p.tap('.selected');
 assert.equal(await p.evaluate(()=>side),'back');
 await p.tap('#turnRecord');
 await p.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await p.locator('.selected').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
 await p.click('.land-sort');

 await p.fill('#landSearch','analog');
 assert.equal(await p.textContent('.land-count'),'1 / 1');
 await p.fill('#landSearch','');
 await p.click('[data-land-sort="genre"]');
 await size(390,844);
 await p.click('#openBatch');await p.fill('#batchShelf','B42');
 const png=await p.screenshot({clip:{x:0,y:0,width:150,height:150}});
 await p.setInputFiles('#batchFiles',{name:'test.png',mimeType:'image/png',buffer:png});
 await p.waitForSelector('.batch-row');await p.reload();await p.waitForFunction(()=>document.querySelector('#batchHomeCount').textContent.includes('1 i kön'));
 await p.click('#openBatch');await p.click('.batch-row button');await p.fill('[name=artist]','Test');await p.fill('[name=title]','Album');
 await p.click('#recordForm button[type=submit]');await p.waitForSelector('#batchDialog[open]');await p.click('#closeBatch');
 await p.fill('#filter','B42 Test');assert.equal(await p.textContent('#position'),'1 / 1');
 await p.click('#edit');assert.equal(await p.inputValue('[name=shelf]'),'B42');await p.fill('[name=shelf]','A13');await p.click('#recordForm button[type=submit]');
 await p.waitForTimeout(180);assert(!await p.isVisible('#batchDialog'));
 await p.reload();await p.fill('#filter','A13');await p.waitForSelector('#edit');
 assert.equal(await p.textContent('#position'),'1 / 1');
 await p.fill('#filter','missing');await p.click('#clearFilters');assert.equal(await p.textContent('#count'),'13 skivor');
 await size(1440,900);
 // Make the OCR-only path deterministic, including on machines with native detection.
 await p.evaluate(()=>{
  delete window.BarcodeDetector;
  window.ZXingBrowser={BrowserMultiFormatReader:class{async decodeFromImageUrl(){throw Error()}}};
 });
 const id='00000000-0000-0000-0000-000000000001';
 await p.route('**/api/vision',route=>route.fulfill({json:{front:'4 006381 333931'}}));
 await p.route('**/api/covers?*',route=>{
  const params=new URL(route.request().url()).searchParams;
  const results=params.get('q')==='4006381333931'?[
   {id,artist:'CD',title:'Ignore',format:'CD',barcode:'4006381333931'},
   {id,artist:'Jazz',title:'Vinyl',format:'Vinyl',barcode:'4006381333931'}
  ]:[];
  return route.fulfill({json:{results}});
 });
 await p.click('#add');
 await p.setInputFiles('#frontFile',{name:'test.png',mimeType:'image/png',buffer:png});
 await p.waitForFunction(()=>document.querySelector('[name=artist]').value==='Jazz');
 assert.equal(await p.inputValue('[name=title]'),'Vinyl');
 assert.equal(await p.inputValue('#query'),'4006381333931');
 assert.equal(await p.evaluate(()=>validBarcode('4006381333932')),'');
 assert.equal(await p.evaluate(()=>validBarcode('ABC4006381333931')),'');
 assert.equal(await p.evaluate(()=>rankPhotoMatches(discogsPhotoResults({results:[
  {title:'Example - Album',format:['Vinyl'],id:123,barcode:['036000291452','4006381333931']}
 ]}),'','4006381333931')[0].edition),true);
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
