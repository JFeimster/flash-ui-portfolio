import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright';

const base=process.env.PORTFOLIO_BASE_URL||'http://127.0.0.1:4173';
const packageData=JSON.parse(fs.readFileSync(new URL('../data/asset-packages.json',import.meta.url),'utf8'));
const componentCount=JSON.parse(fs.readFileSync(new URL('../data/component-vault.json',import.meta.url),'utf8')).records.length;
const routes=Object.keys(packageData.entries),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'flash-ui-sequence-c-'));
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 await context.addInitScript(({first,second})=>localStorage.setItem('flash-ui-portfolio-workspace-v1',JSON.stringify({version:1,favorites:[],collections:[{id:'saved-collection',name:'Sequence C test',assetIds:[first]}],comparisons:[{id:'saved-comparison',name:'Two test designs',assetIds:[first,second],preferredId:first}],remixes:[{id:'saved-remix',name:'Saved remix fixture',config:{primary:{id:first},secondary:{id:second},purpose:'A persisted adaptation context'}}]})),{first:routes[0],second:routes[1]});
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(`${base}/build/`,{waitUntil:'networkidle'});await page.waitForFunction(count=>document.querySelector('#componentCount')?.textContent.includes(`${count} of ${count}`),componentCount);
 assert.ok((await page.locator('#componentCount').textContent()).includes(`${componentCount} of ${componentCount}`),'source-backed component catalog loads');
 await page.locator('#savedContext').selectOption('comparison:saved-comparison');await page.locator('#applySavedContext').click();assert.equal(await page.locator('#functionalAsset').inputValue(),routes[0]);assert.equal(await page.locator('#visualAsset').inputValue(),routes[1]);
 const idea=page.locator('#existingIdea option').nth(1);await page.locator('#existingIdea').selectOption(await idea.getAttribute('value'));await page.locator('#applyExistingIdea').click();
 await page.locator('#productName').fill('Sequence C Funding Workspace');await page.locator('#audience').fill('Small business operators');await page.locator('#purpose').fill('Help operators collect leads, save funding comparisons, and review a plan');await page.locator('#layout').fill('Responsive dashboard with guided intake and comparison results');await page.locator('#functionality').fill('Collect validated lead forms and persist customer records with clear mock states');
 await page.locator('#integrationSearch').fill('forms');await page.locator('[data-integration-check]').first().check();await page.locator('[data-integration-required]').first().selectOption('required');
 await page.locator('#theme').selectOption({index:1});await page.locator('#generate').click();assert.match(await page.locator('#prompt').inputValue(),/Integration plan/);assert.match(await page.locator('#prompt').inputValue(),/Source references/);
 await page.locator('#tab-components').click();await page.locator('#componentSearch').fill('Business Loan True Cost');await page.locator('[data-component-check]').first().check();assert.match(await page.locator('#componentCount').textContent(),new RegExp(`of ${componentCount} source-backed records`));
 await page.locator('#tab-compose').click();await page.locator('#saveQueue').click();assert.equal(await page.locator('.queue-item').count(),1,'first configuration is saved');
 await page.locator('#tab-compose').click();await page.locator('#productName').fill('Sequence C Funding Workspace Two');await page.locator('#generate').click();await page.locator('#saveQueue').click();assert.equal(await page.locator('.queue-item').count(),2,'different build can be added to queue');
 await page.locator('.queue-item').nth(1).getByRole('button',{name:/Move up/}).click();assert.match(await page.locator('.queue-item').first().textContent(),/Sequence C Funding Workspace Two/);
 await page.locator('.queue-item').first().locator('select').first().selectOption('Specified');await page.reload({waitUntil:'networkidle'});await page.locator('#tab-queue').click();assert.equal(await page.locator('.queue-item').count(),2,'ordered queue persists across reload');assert.equal(await page.locator('.queue-item').first().locator('select').first().inputValue(),'Specified');
 await page.locator('.queue-item').first().getByRole('button',{name:/Edit/}).click();await page.locator('#tab-export').click();await page.locator('#packageType').selectOption('source-backed-starter');assert.equal(await page.locator('#downloadZip').isDisabled(),false,'selected source component enables source-backed package');
 const downloadPromise=page.waitForEvent('download');await page.locator('#downloadZip').click();const download=await downloadPromise;const zipPath=path.join(tmp,download.suggestedFilename());await download.saveAs(zipPath);
 const zip=fs.readFileSync(zipPath),names=[],contents=new Map();let cursor=0;while(zip.readUInt32LE(cursor)===0x04034b50){const size=zip.readUInt32LE(cursor+18),nameLength=zip.readUInt16LE(cursor+26),extraLength=zip.readUInt16LE(cursor+28),name=zip.subarray(cursor+30,cursor+30+nameLength).toString(),start=cursor+30+nameLength+extraLength;names.push(name);contents.set(name,zip.subarray(start,start+size));cursor=start+size}assert.ok(names.some(x=>x.startsWith('components/')));assert.ok(names.includes('package-manifest.json'));assert.ok(names.includes('implementation-brief.md'));const manifest=JSON.parse(contents.get('package-manifest.json').toString());assert.equal(manifest.packageType,'source-backed-starter');assert.equal(manifest.validation.built,false);assert.ok(manifest.includedFiles.every(x=>x.sha256));
 await page.locator('#tab-compose').click();await page.locator('#openCopilot').click();await page.waitForURL(/\/copilot\/\?from=product-factory/);assert.equal(await page.locator('#projectName').inputValue(),'Sequence C Funding Workspace Two');assert.match(await page.locator('#audience').inputValue(),/Small business operators/);
 assert.deepEqual(errors,[],'no browser exceptions');await context.close();console.log(`Product factory browser acceptance passed; ${names.length} verified ZIP files; queue persisted and Copilot handoff restored.`);
}finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
