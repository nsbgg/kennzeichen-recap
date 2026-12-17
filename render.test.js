import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderCard} from './render.js';
import {recap} from './core.js';
import {chapters,describeCard,chaptersFor} from './render.js';
import {outlines} from './outlines.js';

test('all regional lists have a country outline',()=>{
  assert.equal(Object.keys(outlines).length,26);
  for(const rings of Object.values(outlines)){
    assert.ok(rings.length&&rings.every(r=>r.length>=6&&r.length%2===0&&r.every(Number.isFinite)));
  }
});
test('each completed country gains a poster after the countries chapter and before the summary',()=>{
  const result=recap([{datum:'2026-03-07',land:'tschechien'}],2026,'datum');
  const model={year:'2026',result,chapters:chaptersFor([{land:'tschechien',total:14},{land:'austria',total:130}])};
  assert.equal(model.chapters.length,10);
  assert.equal(chaptersFor([]).length,8);
  assert.match(describeCard(model,3),/Glückwunsch.*Tschechien.*14 von 14/);
  assert.match(describeCard(model,4),/Österreich.*130 von 130/);
  assert.match(describeCard(model,5),/Tagesrekord/);
  assert.match(describeCard(model,9),/1 Fund.*1 Sammeltag/);
  const labels=[],ctx=new Proxy({fillText:s=>labels.push(String(s))},{get:(t,k)=>t[k]??(()=>{})});
  const canvas={getContext:()=>ctx};
  renderCard(canvas,model,3,{elapsed:0});
  assert.ok(!labels.includes('14 von 14 Kennzeichen'));
  renderCard(canvas,model,3);
  assert.ok(labels.includes('14 von 14 Kennzeichen'));
  assert.ok(labels.includes('4 / 10'));
  renderCard(canvas,model,9);
  assert.ok(labels.includes('10 / 10'));
});
test('all eight posters describe the year and show final facts independently of the playback time',()=>{
  const rows=['2026-03-07','2026-03-08','2026-03-08','2026-05-01'].map(datum=>({datum,land:'deutschland'}));
  const model={result:recap(rows,2026,'datum'),year:2026};
  const facts=[/4 gespeicherte Funde/,/7\. März/,/Deutschland: 4/,/8\. März.*2 Funde/,/März 3/,/Sonntag 2/,/2 Tage/,/4 Funde.*3 Sammeltage/];
  assert.equal(chapters.length,8);
  const labels=[];
  const ctx=new Proxy({fillText:s=>labels.push(String(s))},{get:(t,k)=>t[k]??(()=>{})});
  const canvas={getContext:()=>ctx};
  for(const [i,chapter] of chapters.entries()){
    const description=describeCard(model,i);
    assert.match(description,facts[i]);
    labels.length=0;
    renderCard(canvas,model,i,{elapsed:0});
    const start=labels.slice();
    labels.length=0;
    assert.equal(renderCard(canvas,model,i),description);
    assert.ok(labels.length>start.length,chapter.title);
    assert.ok(!labels.some(s=>/undefined|NaN/.test(s)));
  }
});
test('one-country recaps use singular labels and accessible descriptions',()=>{const labels=[];const ctx=new Proxy({fillText:text=>labels.push(text)},{get:(target,key)=>target[key]??(()=>{})});const canvas={getContext:()=>ctx};const model={year:2025,demo:false,result:{total:42,days:6,countries:[['frankreich',42]],months:Array(12).fill(0)}};assert.match(renderCard(canvas,model,0),/in einem Land/);assert.ok(labels.includes('1 Land'));labels.length=0;renderCard(canvas,model,2);assert.ok(labels.includes('1 Land in deiner Sammlung'));labels.length=0;renderCard(canvas,model,7);assert.ok(labels.includes('Land'));});
test('numbers reveal progressively while the default export is always complete',()=>{const labels=[];const ctx=new Proxy({fillText:text=>labels.push(String(text))},{get:(target,key)=>target[key]??(()=>{})});const canvas={getContext:()=>ctx};const rows=Array.from({length:135},(_,i)=>({land:i<101?'italien':'austria',datum:new Date(Date.UTC(2024,0,1+i%45)).toISOString().slice(0,10)}));
const model={year:2024,result:recap(rows,2024,'datum')};
const description=renderCard(canvas,model,0,{elapsed:0});assert.ok(!labels.includes('135'));labels.length=0;renderCard(canvas,model,0,{elapsed:900});assert.ok(!labels.includes('135'));assert.ok(labels.some(s=>/^\d+$/.test(s)&&Number(s)>0&&Number(s)<135));labels.length=0;assert.equal(renderCard(canvas,model,0),description);assert.ok(labels.includes('135'));assert.ok(labels.includes('45 Sammeltage'));for(let page=1;page<8;page++){labels.length=0;const initial=renderCard(canvas,model,page,{elapsed:0});assert.ok(!labels.includes('101'));assert.ok(!labels.includes('45'));labels.length=0;assert.equal(renderCard(canvas,model,page,{elapsed:Infinity}),initial);assert.ok(labels.length>4);}});
