export function decodeBackup(input,Inflate){
 let bytes=input;
 const starts=s=>new TextDecoder().decode(bytes.slice(0,s.length))===s;
 if(!starts('SQLite format 3')&&!starts('KX1SQLite format 3')){
  const chunks=[];let total=0;const inflater=new Inflate();
  inflater.onData=chunk=>{total+=chunk.length;if(total>100*1024*1024)throw Error('Das entpackte Backup überschreitet 100 MB.');chunks.push(chunk);};
  inflater.push(bytes,true);if(inflater.err)throw Error('Das Backup ist weder SQLite noch ein unterstütztes komprimiertes Backup.');
  bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
 }
 if(starts('KX1SQLite format 3'))bytes=bytes.slice(3);
 if(new TextDecoder().decode(bytes.slice(0,15))!=='SQLite format 3')throw Error('Kein gültiges Kennzeichensammler-Backup.');
 return bytes;
}
export function readTables(SQL,bytes){const db=new SQL.Database(bytes);try{return db.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")[0]?.values.map(([name])=>{const quoted=name.replaceAll('"','""');const res=db.exec(`SELECT * FROM "${quoted}"`,[],{useBigInt:true})[0];return {name,columns:res?.columns||db.exec(`PRAGMA table_info("${quoted}")`)[0]?.values.map(r=>r[1])||[],values:res?.values||[]};})||[];}finally{db.close();}}
