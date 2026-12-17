import {test} from 'node:test';
import assert from 'node:assert/strict';
import {csv, enrich, recap, dateOf, collectionYears, completedCountries} from './core.js';
import {validateCatalog} from './catalog.js';
test('optional catalogs only accept known regions and flat reference fields',()=>{
  const valid={land:'tschechien',id:1,kennzeichen:'XX',ort:'Teststadt'};
  assert.deepEqual(validateCatalog([valid]),[valid]);
  for(const entry of [null,{...valid,id:1.5},{...valid,land:'constructor'},{...valid,datum:'2001-01-01'},{...valid,ort:[]}]){
    assert.throws(()=>validateCatalog([entry]));
  }
  assert.throws(()=>validateCatalog([]));
});

test('only distinct regional IDs collected within the selected year complete a country',()=>{
  const seen=Array.from({length:14},(_,i)=>({land:'tschechien',kennid:4*(i+1),datum:'2026-04-02'}));
  const mapping=seen.map(({land,kennid})=>({land,id:kennid,kennzeichen:'TEST-'+kennid}));
  const partial=[...seen.slice(1),{...seen[0],datum:'2025-12-31'},seen[2],
    {...seen[0],kennid:60},{...seen[0],kennid:9999},{...seen[0],land:'laender',kennid:100}];
  assert.deepEqual(completedCountries(recap(partial,2026,'datum').rows,mapping),[]);
  assert.deepEqual(completedCountries([...partial.slice(0,13),{...seen[0],kennid:4n}],mapping),
    [{land:'tschechien',total:14}]);
});
test('country completions exclude blanks, collapse variants and award UK only once',()=>{
  const mapping=[['uk',4,'AA'],['uk',4,'AB'],['uk2',2,'AA'],['uk2',4,'AB'],
    ['kosovo',1,'01'],['kosovo',2,' '],['laender',100,'CZ']].map(([land,id,kennzeichen])=>({land,id,kennzeichen}));
  const rows=mapping.map(({land,id})=>({land,kennid:id}));
  assert.deepEqual(completedCountries(rows,mapping),[{land:'uk',total:2},{land:'kosovo',total:1}]);
  assert.deepEqual(completedCountries(rows.slice(0,2),mapping),[{land:'uk',total:1}]);
});

test('collection years prioritize the original datum and ignore invalid dates',()=>{
  const rows=['01.01.2025','14.02.2026','31.02.2024','14.02.2026'].map(datum=>({zeit:1704067200,datum}));
  assert.deepEqual(collectionYears(rows,['zeit','datum']),{key:'datum',years:[2026,2025],skipped:1});
});
test('alternative date fields work, identifiers and enrichment are never dates',()=>{
  const rows=[{kennid:1704067200,gesehen_am:'2025-01-02',datum:'2026-01-01'}];
  assert.deepEqual(collectionYears(rows,['kennid','gesehen_am']),{key:'gesehen_am',years:[2025],skipped:0});
  assert.deepEqual(collectionYears(rows,['kennid']),{key:null,years:[],skipped:1});
});
test('import metadata does not create fictitious collection years',()=>{
  const rows=[{datum:'',updated_at:'2025-01-02',import_time:1704067200}];
  assert.deepEqual(collectionYears(rows,Object.keys(rows[0])),{key:null,years:[],skipped:1});
});
test('export preserves all tables, columns, binary and quotes and prevents formulas',()=>{const out=csv([{name:'extra',columns:['note','binary'],values:[['=1+1',new Uint8Array([0,255])],['a;"b',null]]}]); assert.match(out,/extra/);assert.match(out,/'=1\+1/);assert.match(out,/00ff/);assert.match(out,/a;""b/);});
test('mapping enriches without losing unknown fields',()=>{assert.equal(enrich([{land:'austria',kennid:4,note:'x'}],[{land:'austria',id:4,kennzeichen:'A'}])[0].kennzeichen,'A');});
test('recap filters years, ignores invalid dates and counts months',()=>{const r=recap([{datum:'2025-01-02',land:'a'},{datum:'2024-01-01',land:'b'},{datum:'invalid'}],2025,'datum');assert.equal(r.total,1);assert.equal(r.months[0],1);assert.equal(r.countries.length,1);});
test('dates are strict and accept epoch seconds',()=>{assert.equal(dateOf('2025-02-31'),null);assert.equal(dateOf(1735689600).getUTCFullYear(),2025);assert.equal(dateOf(''),null);});
test('invalid dates never throw, offset timestamps use UTC',()=>{assert.equal(dateOf('2025-13-01'),null);assert.equal(dateOf('2025-02-00'),null);assert.equal(dateOf('2025-01-01T00:00:00+02:00').getUTCFullYear(),2024);});
test('big integers do not crash date detection and stay exact in CSV',()=>{assert.equal(dateOf(9007199254740993n),null);assert.match(csv([{name:'x',columns:['id'],values:[[9007199254740993n]]}]),/9007199254740993/);});
test('country plates count toward their actual country, not the source category',()=>{const r=recap([{land:'deutschland',datum:'2026-01-01'},{land:'laender',ort:'Deutschland',datum:'2026-01-02'},{land:'tschechien',datum:'2026-02-01'},{land:'laender',ort:'Tschechien',datum:'2026-02-02'},{land:'austria',datum:'2026-03-01'},{land:'laender',ort:'Österreich',datum:'2026-03-02'}],2026,'datum');assert.deepEqual(r.countries,[['deutschland',2],['tschechien',2],['austria',2]]);assert.equal(r.total,6);});
test('unresolved country plates remain explicitly unknown',()=>{assert.deepEqual(recap([{land:'laender',datum:'2026-01-01'}],2026,'datum').countries,[['Unbekannt',1]]);});
test('UK region tables and Moldovan country plates share their country',()=>{const r=recap([{land:'uk'},{land:'uk2'},{land:'laender',ort:'Großbritannien'},{land:'moldawien'},{land:'laender',ort:'Republik Moldau'}].map(r=>({...r,datum:'2026-01-01'})),2026,'datum');assert.deepEqual(r.countries,[['uk',3],['moldawien',2]]);});

test('recap groups each find by UTC weekday and resolves tied records chronologically',()=>{
  const rows=[
    '2024-01-07','07.01.2024','2024-01-03','2024-01-02T00:30:00+02:00',
    '2024-01-03T19:00:00Z','2024-01-01T00:00:00+02:00','invalid'
  ].map(found=>({found}));
  const r=recap(rows,'2024','found');
  assert.equal(r.firstDay,'2024-01-01');
  assert.equal(r.firstCount,1);
  assert.equal(r.peakDay,'2024-01-03');
  assert.equal(r.peakCount,2);
  assert.deepEqual(r.weekdays,[1,0,2,0,0,0,2]);
  assert.deepEqual(r.rows,rows.slice(0,5));
});

test('years without valid finds have no first day or daily record',()=>{
  const r=recap([{datum:'2026-01-01'},{datum:null}],2025,'datum');
  assert.equal(r.firstDay,null);
  assert.equal(r.firstCount,0);
  assert.equal(r.peakDay,null);
  assert.equal(r.peakCount,0);
  assert.deepEqual(r.weekdays,[0,0,0,0,0,0,0]);
});

test('longest streak counts consecutive days once, crosses leap day and stops at year boundaries',()=>{
  const rows=[
    '2024-03-01','2024-02-28','2024-02-29','2024-02-29','2024-12-31',
    '2024-12-30','2025-01-01','2025-01-02','2025-01-03','2025-01-03'
  ].map(datum=>({datum}));
  assert.equal(recap(rows,2024,'datum').streak,3);
  assert.equal(recap(rows,2025,'datum').streak,3);
  assert.equal(recap(rows,2026,'datum').streak,0);
  assert.equal(recap(rows.slice(-2),2025,'datum').streak,1);
});
