import {StoryController} from './story.js';
import {renderCard,describeCard,chapters,chaptersFor} from './render.js';
import {artwork} from './art.js';
import {CardPlayer} from './playback.js';
import {decodeBackup,readTables} from './backup.js';
import {csv,enrich,recap,collectionYears,completedCountries} from './core.js';
import {yearPicker} from './year-picker.js';
import {pngArchive,posterNumber} from './archive.js';
import {sqliteOptions} from './resources.js';
import {localCatalog,validateCatalog,MAX_CATALOG_BYTES} from './catalog.js';

const $=s=>document.querySelector(s);
const dialog=$('#presentation'),covers=$('#covers'),card=$('#card');
let tables=[],rows=[],model=null,loadId=0;
let mapping=[],mappingPromise,extraTable,dateKey;

function status(s,error=false){
  $('#status').textContent=s;
  $('#status').classList.toggle('error',error);
}
function save(data,name,type){
  const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
  const a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
const picker=yearPicker($('.year-picker'));

const example=Array.from({length:186},(_,i)=>{
  const date=new Date(Date.UTC(2026,0,2+(i*53%359)));
  if(i<14)date.setUTCMonth(4,17);
  if(i>=14&&i<21)date.setUTCMonth(6,i-9);
  return {land:['deutschland','austria','greece','deutschland','deutschland'][i%5],datum:date.toISOString().slice(0,10)};
});
const demo={year:'2026',demo:true,result:recap(example,2026,'datum'),chapters};
let displayedDeck;

function refreshGallery(){
  const blocked=tables.length>0&&!model;
  $('.gallery').hidden=blocked;
  if(blocked)return;
  const deck=(model||demo).chapters;
  if(deck!==displayedDeck){
    buildGallery(deck);
    displayedDeck=deck;
  }
  $('#gallery-info').textContent=(model?model.year+' · ':'')+deck.length+' Kapitel';
  for(const [i,b] of [...covers.children].entries()){
    b.setAttribute('aria-label',(model?'Kapitel öffnen: ':'Demo ansehen: ')+deck[i].title);
  }
  scrollState();
}
function reset(){
  model=null;rows=[];tables=[];
  extraTable=null;
  $('#catalog-box').hidden=true;
  $('#catalog-status').textContent='';
  picker.close();
  $('#intro').hidden=false;$('#demo').hidden=false;$('#recap').hidden=true;
  $('#choose').textContent='Backup auswählen';
  refreshGallery();
}
function updateYear(year){
  const result=year?recap(rows,year,dateKey):null;
  model=result?{year,result,chapters:chaptersFor(completedCountries(result.rows,mapping))}:null;
  $('#summary').textContent=model?model.result.total.toLocaleString('de-DE')+(model.result.total===1?' Fund':' Funde')+' in '+year:'Deine Sammlung';
  $('#present').disabled=!model;
  refreshGallery();
}
function ready(columns){
  $('#intro').hidden=true;$('#demo').hidden=true;$('#recap').hidden=false;
  $('#choose').textContent='Anderes Backup auswählen';
  const {key,years,skipped}=collectionYears(rows,columns);
  $('#date-help').textContent=!years.length?'Kein Sammeljahr erkannt. Alle Daten sind als CSV verfügbar.':
    skipped?'Funde ohne gültiges Datum werden ausgelassen ('+skipped+').':'';
  dateKey=key;
  picker.setYears(years,updateYear);
  $('#catalog-box').hidden=mapping.length>0;
  $(years.length>1?'#year':years.length?'#present':'#csv').focus();
}
function setReading(busy){
  $('#import').setAttribute('aria-busy',String(busy));
  $('.gallery').inert=busy;
}

function applyCatalog(seen,catalog){
  const raw=seen.values.map(v=>Object.fromEntries(seen.columns.map((c,i)=>[c,v[i]])));
  rows=catalog.length?enrich(raw,catalog):raw;
  mapping=catalog;
  if(catalog.length){
    const columns=[...new Set(rows.flatMap(Object.keys))];
    extraTable={name:'recap_zuordnung',columns,values:rows.map(r=>columns.map(c=>r[c]))};
  }
}

$('#catalog').onchange=async event=>{
  const input=event.currentTarget,file=input.files[0],id=loadId;
  if(!file)return;
  const message=$('#catalog-status');
  input.disabled=true;
  try{
    if(file.size>MAX_CATALOG_BYTES)throw Error('Der Katalog ist größer als 10 MB.');
    const data=await file.text();
    if(id!==loadId)return;
    const catalog=validateCatalog(JSON.parse(data));
    applyCatalog(tables.find(t=>t.name==='gesehen'),catalog);
    mappingPromise=Promise.resolve(catalog);
    updateYear(model?.year);
    $('#catalog-box').hidden=true;
    status('Katalog geladen · '+rows.length+' Einträge insgesamt');
    $(model?'#present':'#csv').focus();
  }catch(error){
    if(id!==loadId)return;
    message.classList.add('error');
    message.textContent=error instanceof SyntaxError?'Die Datei enthält kein gültiges JSON.':error.message;
  }finally{input.value='';input.disabled=false}
};

async function loadTables(bytes){
  const SQL=await window.initSqlJs(sqliteOptions());
  const loaded=readTables(SQL,bytes);
  const seen=loaded.find(t=>t.name==='gesehen');
  if(!seen)throw Error('Die Tabelle „gesehen“ fehlt. Bitte ein Kennzeichensammler-Backup auswählen.');
  return {loaded,seen};
}

async function load(file){
  if(!file)return;
  const id=++loadId;
  reset();setReading(true);status('Backup wird lokal gelesen …');
  // Start the minimum display time on the loader's first frame, alongside the import.
  await new Promise(requestAnimationFrame);
  if(id!==loadId)return;
  const minimumDisplay=new Promise(resolve=>setTimeout(resolve,1000));
  try{
    if(file.size>30*1024*1024)throw Error('Die Datei ist größer als 30 MB. Bitte wähle ein kleineres Backup.');
    const buffer=await file.arrayBuffer();
    if(id!==loadId)return;
    const bytes=decodeBackup(new Uint8Array(buffer),window.pako.Inflate);
    mappingPromise??=localCatalog().catch(()=>[]);
    const [{loaded,seen},catalog]=await Promise.all([loadTables(bytes),mappingPromise]);
    if(id!==loadId)return;
    tables=loaded;
    applyCatalog(seen,catalog);
    await minimumDisplay;
    if(id!==loadId)return;
    status(file.name+' · '+rows.length+' Einträge insgesamt');
    ready(seen.columns);
  }catch(e){
    await minimumDisplay;
    if(id!==loadId)return;
    reset();status(e.message||'Backup konnte nicht gelesen werden.',true);
  }finally{
    if(id===loadId){
      setReading(false);
      $('#file').value='';
    }
  }
}
$('#file').onchange=e=>load(e.target.files[0]);
document.addEventListener('dragover',e=>{
  if(!e.dataTransfer.types.includes('Files'))return;
  e.preventDefault();if(!$('dialog[open]'))document.body.classList.add('drag');
});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
document.addEventListener('drop',e=>{
  e.preventDefault();document.body.classList.remove('drag');
  if(!$('dialog[open]'))load(e.dataTransfer.files[0]);
});
$('#csv').onclick=()=>save(csv(extraTable?[...tables,extraTable]:tables),'kennzeichen-alle-daten.csv','text/csv;charset=utf-8');
for(const button of [$('#help'),$('#footer-help')]){
  button.onclick=()=>$('#about').showModal();
}

function scrollState(){
  $('#back').disabled=covers.scrollLeft<2;
  $('#forward').disabled=covers.scrollLeft+covers.clientWidth>=covers.scrollWidth-2;
}
function buildGallery(deck){
  covers.replaceChildren();
  const progress=$('#progress');
  progress.replaceChildren();
  for(const [i,chapter] of deck.entries()){
    const {title,bg,ink,award}=chapter;
    const b=document.createElement('button');
    b.className='cover';b.style.setProperty('--bg',bg);b.style.setProperty('--fg',ink);
    b.innerHTML='<span></span><svg aria-hidden="true"><use href="#arrow"/></svg><canvas width="840" height="630" aria-hidden="true"></canvas><strong></strong>';
    b.querySelector('span').textContent=posterNumber(i);
    b.querySelector('strong').textContent=title;
    if(award)b.classList.add('award');
    const context=b.querySelector('canvas').getContext('2d');
    context.translate(420,315);context.scale(.9,.9);artwork(context,chapter);
    b.onclick=()=>openStory(i,b);covers.append(b);
    const segment=document.createElement('button');
    segment.dataset.chapter=i;segment.setAttribute('aria-label','Kapitel '+(i+1)+': '+title);
    progress.append(segment);
  }
  covers.scrollLeft=0;
}
function scrollGallery(direction){
  const [a,b]=covers.children;
  covers.scrollBy({left:direction*(b.offsetLeft-a.offsetLeft)*Math.max(1,Math.floor(covers.clientWidth/b.offsetWidth)-1)});
}
$('#back').onclick=()=>scrollGallery(-1);
$('#forward').onclick=()=>scrollGallery(1);
covers.onscroll=scrollState;window.addEventListener('resize',scrollState);
refreshGallery();

const player=new CardPlayer(card,renderCard);
let active;
const controller=new StoryController({
  dialog,
  onChange:(page,direction)=>{
    const deck=active.chapters,scene=deck[page];
    dialog.style.setProperty('--scene',page===deck.length-1?scene.accent:scene.bg);
    dialog.style.setProperty('--bend',page%2?'-1':'1');
    if(!controller.reduce.matches){
      const tracks=$('#tracks');
      tracks.getAnimations().forEach(animation=>animation.cancel());
      tracks.animate([
        {transform:'scale(.64)',opacity:0},
        {transform:'scale(.94)',opacity:.82,offset:.36},
        {transform:'scale(1)',opacity:.19}
      ],{duration:1650,easing:'cubic-bezier(.16,.65,.3,1)'});
    }
    $('#position').textContent=(page+1)+' / '+deck.length+' · '+scene.title;
    card.setAttribute('aria-label',describeCard(active,page));
    player.show(active,page,{transition:!!direction,direction:direction||1});
  },
  onStop:()=>{player.finish();active=null}
});
function openStory(index,opener){
  active=model||demo;
  $('#export-status').textContent='';
  controller.open(index,opener);
}
$('#present').onclick=e=>openStory(0,e.currentTarget);
$('#demo').onclick=e=>openStory(0,e.currentTarget);

async function png(data,page){
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1350;
  renderCard(canvas,data,page);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    canvas.width=0;
    if(blob)resolve(blob);else reject(Error('Die Grafik konnte nicht gespeichert werden.'));
  },'image/png'));
}
async function download(all){
  const data=active,page=controller.index;
  const name=(data.demo?'beispiel-':'')+'kennzeichen-'+data.year;
  const button=all?$('#all'):$('#png');
  if(button.getAttribute('aria-disabled')==='true')return;
  button.setAttribute('aria-disabled','true');controller.pause();
  $('#export-status').textContent='';
  try{
    await document.fonts.ready;
    if(all){
      const files=[];
      for(let i=0;i<data.chapters.length;i++)files.push(await png(data,i));
      save(await pngArchive(files),name+'.zip');
    }else save(await png(data,page),name+'-'+posterNumber(page)+'.png');
  }catch{
    const message='Export fehlgeschlagen. Bitte erneut versuchen.';
    if(dialog.open)$('#export-status').textContent=message;
    else status(message,true);
  }finally{button.removeAttribute('aria-disabled')}
}
$('#png').onclick=()=>download(false);
$('#all').onclick=()=>download(true);
$('#file').disabled=false;
$('#demo').disabled=false;
