import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {once} from 'node:events';
import {createServer} from './server.cjs';

test('social previews use the published JPEG without running the app',async t=>{
  const server=createServer();
  server.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const html=await (await fetch(base)).text();
  const meta=Object.fromEntries([...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)].map(m=>[m[1],m[2]]));
  assert.equal(meta['og:url'],'https://kennzeichen-recap.noahsbeller.de/');
  assert.equal(meta['og:image'],meta['og:url']+'share.jpg');
  assert.equal(meta['twitter:image'],meta['og:image']);
  assert.equal(meta['twitter:card'],'summary_large_image');
  assert.ok(meta['og:image:alt']&&meta['og:description']);
  const preview=await fetch(base+new URL(meta['og:image']).pathname);
  assert.equal(preview.status,200);
  assert.equal(preview.headers.get('content-type'),'image/jpeg');
  const bytes=Buffer.from(await preview.arrayBuffer());
  assert.equal(bytes.readUInt16BE(0),0xffd8);
  const frame=bytes.indexOf(Buffer.from([0xff,0xc0]));
  assert.ok(frame>=0);
  assert.equal(bytes.readUInt16BE(frame+5),Number(meta['og:image:height']));
  assert.equal(bytes.readUInt16BE(frame+7),Number(meta['og:image:width']));
});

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
