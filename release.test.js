import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {once} from 'node:events';
import {createServer} from './server.cjs';

test('public bundle embeds only the SQLite engine as packed data',()=>{
  const bundle=readFileSync('offline.js','utf8');
  const blobs=[...bundle.matchAll(/['"]([a-zA-Z0-9+/=]{4096,})['"]/g)];
  assert.equal(blobs.length,1);
  assert.deepEqual(gunzipSync(Buffer.from(blobs[0][1],'base64')),readFileSync('vendor/sql-wasm.wasm'));
});
test('development server limits reads to website assets',async t=>{
  const server=createServer();
  server.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  for(const path of ['/','/LICENSE','/app.js','/vendor/sql-wasm.wasm']){
    const response=await fetch(base+path);
    assert.equal(response.status,200,path);
    await response.arrayBuffer();
  }
  for(const path of ['/.git/config','/exports/personal/testbericht.json','/package.json','/personal-check.mjs','/catalog.local.js','/node_modules/rollup/package.json','/.env']){
    assert.equal((await fetch(base+path)).status,404,path);
  }
  assert.equal((await fetch(base+'/mapping.json',{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
});
