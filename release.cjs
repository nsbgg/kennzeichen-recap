const fs=require('node:fs');
const path=require('node:path');

// Share a positive list between the local server and the static release.
const assets=[
  'index.html','style.css','road.png','share.jpg','logo.svg','offline.js','LICENSE',
  'app.js','art.js','archive.js','backup.js','catalog.js','core.js','motion.js',
  'outlines.js','playback.js','render.js','resources.js','story.js','year-picker.js',
  'vendor/sql-wasm.js','vendor/sql-wasm.wasm','vendor/pako.min.js',
  'vendor/manrope.ttf','vendor/plex-regular.ttf',
  'vendor/LICENSE-IBM-Plex-Sans','vendor/LICENSE-Manrope','vendor/LICENSE-pako','vendor/LICENSE-sql.js','vendor/LICENSE-zlib'
];
module.exports={assets};

if(require.main===module){
  const target=path.join(__dirname,'dist');
  fs.mkdirSync(path.join(target,'vendor'),{recursive:true});
  for(const name of fs.readdirSync(target,{recursive:true})){
    const item=fs.lstatSync(path.join(target,name));
    if(item.isSymbolicLink()||!(name==='vendor'&&item.isDirectory()||item.isFile()&&assets.includes(name.replaceAll('\\','/')))){
      throw Error('Unerwartete Datei in dist. Bitte vor der Veröffentlichung prüfen: '+name);
    }
  }
  for(const file of assets)fs.copyFileSync(path.join(__dirname,file),path.join(target,file));
  console.log('Statische Website in dist/ erstellt.');
}
