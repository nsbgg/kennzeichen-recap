import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {validateCatalog,MAX_CATALOG_BYTES} from './catalog.js';

// Explicit local opt-in. The public build never reads this file or the original JSON.
const bytes=readFileSync('mapping.json');
if(bytes.length>MAX_CATALOG_BYTES)throw Error('Der Katalog ist größer als 10 MB.');
validateCatalog(JSON.parse(bytes.toString('utf8')));
const data=gzipSync(bytes).toString('base64');
writeFileSync('catalog.local.js',"// Private local catalog. Do not distribute.\nwindow.kennzeichenCatalog='"+data+"';\n");
console.log('Lokaler Katalog für den Dateistart erstellt.');
