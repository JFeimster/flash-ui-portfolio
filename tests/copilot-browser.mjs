import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=process.env.PLAYWRIGHT_BASE_URL||'http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),apiCalls=[];
 page.on('request',request=>{if(new URL(request.url()).pathname==='/api/copilot')apiCalls.push(request.url())});
 await page.goto(`${base}/copilot/`,{waitUntil:'networkidle'});
 await page.locator('#projectName').fill('Offline Beta Acceptance');
 await page.locator('#audience').fill('Independent operators');
 await page.locator('#prompt').fill('Preserve this authored prompt until I apply a preview.');
 await page.locator('#compose').click();
 const preview=await page.locator('#promptPreview').inputValue();
 assert.ok(preview.includes('Offline Beta Acceptance'),'offline composition creates a useful preview');
 assert.equal(await page.locator('#prompt').inputValue(),'Preserve this authored prompt until I apply a preview.','preview leaves the editor unchanged');
 assert.equal(await page.locator('#applyPreview').isDisabled(),false,'preview can be explicitly applied');
 page.once('dialog',async dialog=>{assert.match(dialog.message(),/Replace your current prompt/);await dialog.accept()});
 await page.locator('#applyPreview').click();
 assert.equal(await page.locator('#prompt').inputValue(),preview,'apply transfers the reviewed preview to the editor');
 assert.equal(await page.locator('#applyPreview').isDisabled(),true,'applied preview is cleared');
 assert.match(await page.locator('#aiAvailability').textContent(),/AI disabled/i);
 await page.locator('#aiRun').click();
 assert.match(await page.locator('#status').textContent(),/Set operator access first/i);
 await page.locator('#suggest').click();
 assert.ok((await page.locator('#suggestions').textContent()).length>0,'offline rule suggestions remain available');
 assert.deepEqual(apiCalls,[],'disabled live AI makes no API request');
 console.log('Creation Copilot browser acceptance passed: preview/apply, disabled live action, offline suggestions.');
}finally{await browser.close()}
