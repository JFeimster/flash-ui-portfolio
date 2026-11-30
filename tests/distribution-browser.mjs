import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright';
import http from 'node:http';
import {distributionPackage} from '../assets/js/asset-distribution-core.mjs';
const base=process.env.PORTFOLIO_BASE_URL||'http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/tools/cash-runway/');await page.getByRole('link',{name:/Customize & distribute/}).click();await page.waitForFunction(()=>document.querySelector('#product')?.options.length>3);
 for(const widget of ['loan','runway','workingCapital']){
  await page.locator('#product').selectOption('widget:'+widget);await page.locator('#brand').fill('Partner test');await page.locator('#heading').fill('Your funding scenario');await page.locator('#cta').fill('https://example.com/start?keep=1#next');await page.locator('#ctaLabel').fill('Review options');await page.locator('#disclosure').fill('Illustrative estimate only. Partner compensation may apply.');await page.locator('#partner').fill('assigned-test');await page.locator('#campaignName').fill('Launch trial');await page.getByRole('button',{name:'Update preview & outputs'}).click();
  const frame=page.frameLocator('#preview');await frame.getByRole('heading',{name:'Your funding scenario'}).waitFor();assert.ok(await frame.locator('#results strong').count()>=3);assert.match(await frame.getByRole('link',{name:'Review options'}).getAttribute('href'),/keep=1/);assert.match(await page.locator('#embed').inputValue(),/iframe/);
  const embed=await page.locator('#embed').inputValue(),embedded=await context.newPage();await embedded.setViewportSize({width:375,height:900});await embedded.setContent(embed);const inner=embedded.frameLocator('iframe');await inner.locator('#results strong').first().waitFor();assert.equal(await inner.locator('body').evaluate(e=>e.scrollWidth<=innerWidth),true);await inner.locator('input').first().fill('100000');await inner.getByRole('button',{name:'Calculate',exact:true}).click();assert.match(await inner.getByRole('status').textContent(),/Calculated locally/);await embedded.close();
 }
 await page.locator('#leadDestination').fill('https://example.com/form');await page.locator('#source').fill('partner network');await page.getByRole('button',{name:'Update preview & outputs'}).click();assert.equal(new URL(await page.locator('#attribution').inputValue()).hash,'#next');
 await page.locator('#save').click();await page.reload();await page.locator('#saved option').nth(1).waitFor({state:'attached'});await page.locator('#saved').selectOption({index:1});await page.locator('#restore').click();assert.equal(await page.locator('#brand').inputValue(),'Partner test');
 await page.locator('#saveBuild').click();assert.match(await page.locator('#status').textContent(),/attached/);
 for(const kit of ['website-embed','standalone-tool','lead-magnet','affiliate-distribution']){await page.locator('#kit').selectOption(kit);const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#exportKit').click()]);const file=path.join(await fs.mkdtemp(path.join(os.tmpdir(),'flash-distribution-')),download.suggestedFilename());await download.saveAs(file);const bytes=await fs.readFile(file);assert.equal(bytes.readUInt32LE(),0x04034b50);assert.ok(bytes.includes(Buffer.from('package-manifest.json')));}
 await page.goto(base+'/build/');await page.locator('#tab-components').click();await page.locator('#componentReuse').selectOption('distribution');assert.match(await page.locator('#componentCount').textContent(),/^0 of/);await page.locator('#componentReuse').selectOption('reference');assert.ok(await page.locator('.component').count()>0);assert.match(await page.locator('.component').first().textContent(),/SHA-256|license/i);
 // Serve only generated package bytes on a separate origin: no repository assets can fill missing dependencies.
 for(const widget of ['loan','runway','workingCapital']){
  const files=await distributionPackage({widget,title:'Standalone verification',disclosure:'Illustrative estimate only.'},'standalone-tool',{origin:base,loadText:async route=>{const r=await fetch(base+route);assert.ok(r.ok);return (await r.text()).replace(/\r\n?/g,'\n');}});
  const server=http.createServer((req,res)=>{const name=req.url==='/'?'index.html':req.url.slice(1),file=files.find(f=>f.name===name);if(!file){res.writeHead(404).end();return;}res.setHeader('Content-Type',name.endsWith('.mjs')?'text/javascript':name.endsWith('.css')?'text/css':'text/html');res.end(file.bytes);});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.locator('#results strong').first().waitFor();assert.ok(await page.locator('#results strong').count()>=3);await page.getByRole('button',{name:'Reset',exact:true}).click();assert.match(await page.getByRole('status').textContent(),/Calculated locally/);}finally{await new Promise(resolve=>server.close(resolve));}
 }
 assert.deepEqual(errors,[]);console.log('PASS: all eight Sequence D workflows; three runtime embeds at 375px; four downloaded ZIPs; persistence and reference-only component gating.');
}finally{await browser.close();}
