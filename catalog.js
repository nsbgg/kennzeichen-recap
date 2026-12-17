import {outlines} from './outlines.js';

const fields=new Set(['land','id','kennzeichen','ort','ableitung','bundesland','besonderes','alt','punkte','sourceTable']);
const regions=new Set([...Object.keys(outlines),'uk2','laender']);
export const MAX_CATALOG_BYTES=10*1024*1024;

export function validateCatalog(data){
  const valid=Array.isArray(data)&&data.length>0&&data.length<=50000&&data.every(row=>
    row&&regions.has(row.land)&&Number.isSafeInteger(row.id)&&row.id>=0&&
    typeof row.kennzeichen==='string'&&Object.entries(row).every(([key,value])=>
      fields.has(key)&&(typeof value==='string'||Number.isFinite(value))));
  if(!valid)throw Error('Ungültiger Katalog. Bitte die JSON-Datei und die Felder land, id und kennzeichen prüfen.');
  return data;
}

// Fetch the pinned document as text. Never render its HTML or execute its scripts.
async function publicCatalog(){
  const response=await fetch('https://raw.githubusercontent.com/DerWahreManni/DerWahreManni.github.io/d49f872336a160206d2742959dcfe652467d680f/fehlende-kennzeichen-druckvorlage.html',{
    integrity:'sha256-4IQqKhk2+59SpCX/1nZETo/eSoIkQZG09UO/vW8chyk=',
    credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
    signal:AbortSignal.timeout(6000)
  });
  if(!response.ok)return [];
  const source=await response.text();
  const json=source.match(/<script id="plateMapping" type="application\/json">([\s\S]*?)<\/script>/);
  return json?validateCatalog(JSON.parse(json[1])):[];
}

// Keep the local entry point for older cached copies of app.js.
export async function localCatalog(){
  if(location.protocol==='file:'){
    const encoded=await new Promise(resolve=>{
      const script=document.createElement('script');
      script.onload=()=>resolve(window.kennzeichenCatalog);
      script.onerror=()=>resolve(null);
      script.src='./catalog.local.js';
      document.head.append(script);
    });
    if(!encoded)return [];
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    return validateCatalog(JSON.parse(new TextDecoder().decode(window.pako.ungzip(bytes))));
  }
  if(!['localhost','127.0.0.1'].includes(location.hostname))return [];
  const response=await fetch('mapping.json',{cache:'no-store',headers:{'X-Recap-Local':'1'}});
  if(!response.ok||response.status===204)return [];
  return validateCatalog(await response.json());
}

export function loadCatalog(){
  const local=location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname);
  return (local?localCatalog():publicCatalog()).catch(()=>[]);
}
