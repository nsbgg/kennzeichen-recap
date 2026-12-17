export function csv(tables) {
 const columns=[...new Set(tables.flatMap(t=>t.columns))];
 const cell=v=>{let s=v instanceof Uint8Array?Array.from(v,x=>x.toString(16).padStart(2,'0')).join(''):String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 return '\uFEFF'+[['__table',...columns].map(cell).join(';'),...tables.flatMap(t=>t.values.map(row=>[t.name,...columns.map(c=>row[t.columns.indexOf(c)])].map(cell).join(';')))].join('\r\n');
}
export function enrich(rows,mapping){const map=new Map(mapping.map(r=>[`${r.land}::${r.id}`,r]));return rows.map(r=>({...map.get(`${r.land}::${r.kennid}`),...r}));}
export function dateOf(v){
 if(v===null||v===undefined||v==='')return null;
 if(typeof v==='bigint'){if(v>BigInt(Number.MAX_SAFE_INTEGER)||v<BigInt(Number.MIN_SAFE_INTEGER))return null;v=Number(v);}
 let d;
 if(typeof v==='number'||/^\d{10}(\d{3})?$/.test(v)){let n=Number(v);d=new Date(n<1e12?n*1000:n);}
 else {let s=String(v);let m=s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);if(m)s=`${m[3]}-${m[2]}-${m[1]}`;if(!/^\d{4}-\d{2}-\d{2}(?:[ T].*)?$/.test(s))return null;const day=new Date(s.slice(0,10)+'T12:00:00Z');if(Number.isNaN(+day)||s.slice(0,10)!==day.toISOString().slice(0,10))return null;d=new Date(s.length===10?s+'T12:00:00Z':s);}
 return Number.isNaN(+d)||d.getUTCFullYear()<1990||d.getUTCFullYear()>2100?null:d;
}
export function collectionYears(rows,columns){
  // Only consider original backup fields. A numeric plate ID can resemble a Unix timestamp.
  const keys=new Map(columns.map(key=>[key.toLowerCase(),key]));
  for(const field of ['datum','funddatum','gesehen_am','date','seen_at','found_at','datetime','timestamp','zeit','time']){
    const key=keys.get(field);
    if(!key)continue;
    const years=new Set();
    let skipped=0;
    for(const row of rows){
      const date=dateOf(row[key]);
      if(date)years.add(date.getUTCFullYear());
      else skipped++;
    }
    if(years.size)return {key,years:[...years].sort((a,b)=>b-a),skipped};
  }
  return {key:null,years:[],skipped:rows.length};
}
// Compare the year's finds against the regional catalog, not the number of sightings.
export function completedCountries(yearRows,mapping){
  const found=new Map(),required=new Map();
  for(const {land,kennid} of yearRows){
    if(land==='laender'||kennid==null)continue;
    if(!found.has(land))found.set(land,new Set());
    found.get(land).add(String(kennid));
  }
  for(const {land,id,kennzeichen} of mapping){
    if(!found.has(land)||!kennzeichen?.trim())continue;
    if(!required.has(land))required.set(land,new Set());
    required.get(land).add(String(id));
  }
  const awards=new Map();
  for(const [source,ids] of required){
    const seen=found.get(source);
    if(seen.size<ids.size||![...ids].every(id=>seen.has(id)))continue;
    // The two British catalogs represent different levels of detail.
    const land=source==='uk2'?'uk':source;
    awards.set(land,Math.max(awards.get(land)??0,ids.size));
  }
  return [...awards].map(([land,total])=>({land,total})).sort((a,b)=>b.total-a.total||a.land.localeCompare(b.land));
}
function countryKey(row){
 const land=String(row.land??'').trim().toLocaleLowerCase('de-DE');
 if(land!=='laender')return land==='uk2'?'uk':land||'Unbekannt';
 const name=String(row.ort??'').trim().toLocaleLowerCase('de-DE');
 const aliases={'österreich':'austria','griechenland':'greece','rumänien':'romania','türkei':'turkey','nordmazedonien':'nmk','großbritannien':'uk','republik moldau':'moldawien'};
 return aliases[name]||name||'Unbekannt';
}
export function recap(rows,year,key){
  const selected=[],targetYear=Number(year);
  const months=Array(12).fill(0),weekdays=Array(7).fill(0);
  const countries=new Map(),daily=new Map();
  for(const row of rows){
    const date=dateOf(row[key]);
    if(date?.getUTCFullYear()!==targetYear)continue;
    selected.push(row);
    months[date.getUTCMonth()]++;
    weekdays[(date.getUTCDay()+6)%7]++;
    const day=date.toISOString().slice(0,10);
    daily.set(day,(daily.get(day)??0)+1);
    const country=countryKey(row);
    countries.set(country,(countries.get(country)??0)+1);
  }

  const days=[...daily.keys()].sort();
  const firstDay=days[0]??null;
  let peakDay=null,peakCount=0;
  let previousMidnight=NaN,run=0,streak=0;
  for(const day of days){
    const count=daily.get(day);
    if(count>peakCount){peakCount=count;peakDay=day;}
    // ISO date-only strings parse at UTC midnight, independent of DST.
    const midnight=Date.parse(day);
    run=midnight-previousMidnight===86_400_000?run+1:1;
    streak=Math.max(streak,run);
    previousMidnight=midnight;
  }
  return {
    total:selected.length,months,days:days.length,countries:[...countries].sort((a,b)=>b[1]-a[1]),rows:selected,
    firstDay,firstCount:daily.get(firstDay)??0,peakDay,peakCount,weekdays,streak
  };
}
