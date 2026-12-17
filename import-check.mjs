// Exercise the distributed index.html exactly as opened by double-clicking it.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import initSqlJs from './vendor/sql-wasm.js';

const SQL=await initSqlJs();
const db=new SQL.Database();
db.run(`CREATE TABLE gesehen(kennid INTEGER, land TEXT, zeit INTEGER, datum TEXT);
  INSERT INTO gesehen VALUES(5,'austria',1704067200,'31.12.2025'),
    (8,'austria',1704067200,'03.02.2026'),(4,'austria',1704067200,'04.02.2026');`);
const sample={name:'KennzeichensammlerBackupX',mimeType:'application/octet-stream',buffer:Buffer.from(db.export())};
for(const [land,count] of [['tschechien',14],['kosovo',7]]){
  for(let i=1;i<=count;i++)db.run("INSERT INTO gesehen VALUES(?,?,NULL,'01.03.2026')",[4*i,land]);
}
const complete={...sample,buffer:Buffer.from(db.export())};
db.run("UPDATE gesehen SET zeit=NULL, datum='ungültig'");
const undated={...sample,buffer:Buffer.from(db.export())};
db.close();

const browser=await chromium.launch();
try{
  const page=await browser.newPage({reducedMotion:'no-preference'});
  page.setDefaultTimeout(5000);
  const requests=[];
  page.on('request',req=>{
    if(/^https?:/.test(req.url()))requests.push(req.url());
  });
  await page.context().setOffline(true);
  await page.goto(new URL('dist/index.html',import.meta.url).href);
  const reading=page.locator('#import');
  await reading.evaluate(el=>{
    new MutationObserver(()=>{
      if(el.getAttribute('aria-busy')==='true'){
        performance.mark('reading-start');
      }else if(performance.getEntriesByName('reading-start').length){
        performance.measure('reading','reading-start');
      }
    }).observe(el,{attributes:true,attributeFilter:['aria-busy']});
  });
  const pick=async file=>{
    const [chooser]=await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByRole('button',{name:/Backup auswählen/}).click()
    ]);
    await chooser.setFiles(file);
  };
  await pick(sample);
  await page.getByText('2 Funde in 2026',{exact:true}).waitFor();
  const durations=()=>page.evaluate(()=>performance.getEntriesByName('reading').map(entry=>entry.duration));
  const [firstRead]=await durations();
  assert.ok(firstRead>=1000,`Loading indicator closed after ${firstRead} ms`);
  assert.equal(await page.getByText(/Funddatum/i).count(),0);
  const year=page.getByRole('button',{name:/Sammeljahr/});
  await year.click();
  assert.deepEqual(await page.getByRole('option').allTextContents(),['2026','2025']);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  assert.equal(await year.getAttribute('aria-expanded'),'false');
  assert.equal(await year.textContent(),'2026');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.getByText('1 Fund in 2025',{exact:true}).waitFor();
  assert.equal(await page.locator('#gallery-info').textContent(),'2025 · 8 Kapitel');
  await page.getByRole('button',{name:'Story starten'}).click();
  await page.getByRole('img',{name:/1 gespeicherter Fund in einem Land/}).waitFor();
  const road=await page.locator('#tracks').evaluate(tracks=>{
    const [animation]=tracks.getAnimations();
    animation.pause();
    animation.currentTime=animation.effect.getComputedTiming().endTime-1000/60;
    const lastFrame=tracks.getBoundingClientRect();
    animation.finish();
    const still=tracks.getBoundingClientRect();
    return {lastFrame:lastFrame.width,still:still.width};
  });
  assert.ok(Math.abs(road.lastFrame-road.still)<1,
    `Road width jumps from ${road.lastFrame} to ${road.still} px at rest`);
  const [poster]=await Promise.all([page.waitForEvent('download'),page.locator('#png').click()]);
  assert.equal(poster.suggestedFilename(),'kennzeichen-2025-01.png');
  await page.keyboard.press('Escape');
  const [download]=await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button',{name:'Alle Daten als CSV'}).click()
  ]);
  const data=await readFile(await download.path(),'utf8');
  assert.doesNotMatch(data,/recap_zuordnung/);
  assert.match(data,/03\.02\.2026/);
  assert.match(data,/31\.12\.2025/);
  await pick(complete);
  await page.getByText('23 Funde in 2026',{exact:true}).waitFor();
  assert.equal(await page.locator('#gallery-info').textContent(),'2026 · 8 Kapitel');
  const catalog=page.locator('#catalog');
  await catalog.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('[{}]')});
  await page.locator('#catalog-status.error').waitFor();
  assert.ok(await page.locator('#csv').isEnabled());
  const reference=[];
  for(const [land,count] of [['tschechien',14],['kosovo',7]]){
    for(let i=1;i<=count;i++)reference.push({land,id:4*i,kennzeichen:'TEST-'+i,ort:'Beispielstadt'});
  }
  await catalog.setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(reference))});
  await page.getByText('2026 · 10 Kapitel',{exact:true}).waitFor();
  const [enriched]=await Promise.all([page.waitForEvent('download'),page.locator('#csv').click()]);
  assert.match(await readFile(await enriched.path(),'utf8'),/Beispielstadt/);
  await page.getByRole('button',{name:'Kapitel öffnen: Tschechien'}).click();
  await page.getByRole('img',{name:/Glückwunsch.*Tschechien.*14 von 14/}).waitFor();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('img',{name:/Glückwunsch.*Kosovo.*7 von 7/}).waitFor();
  await page.keyboard.press('End');
  await page.getByText('10 / 10 · Dein Jahr').waitFor();
  const [zip]=await Promise.all([page.waitForEvent('download'),page.locator('#all').click()]);
  const archive=await readFile(await zip.path());
  assert.equal(archive.readUInt16LE(archive.length-12),10);
  await page.keyboard.press('Escape');
  await year.click();
  await page.getByRole('option',{name:'2025'}).click();
  assert.equal(await page.locator('#gallery-info').textContent(),'2025 · 8 Kapitel');
  assert.equal(await page.locator('.cover').count(),8);
  await pick(undated);
  await page.getByText('Deine Sammlung',{exact:true}).waitFor();
  assert.equal(await year.isVisible(),false);
  assert.equal(await page.locator('#present').isDisabled(),true);
  assert.equal(await page.locator('#csv').isEnabled(),true);
  await pick({...sample,buffer:Buffer.from('invalid')});
  await page.locator('#status.error').waitFor();
  await pick(sample);
  await page.getByText('2 Funde in 2026',{exact:true}).waitFor();
  const times=await durations();
  assert.equal(times.length,5);
  assert.ok(times.every(ms=>ms>=1000),`Loading indicator durations: ${times}`);
  console.log('Loading indicator durations (ms)',times.map(Math.round));
  assert.deepEqual(requests,[]);
  console.log('Offline import, year picker, story, PNG, full CSV and retry passed.');
}finally{
  await browser.close();
}
