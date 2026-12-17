import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadCatalog} from './catalog.js';

function hosted(t,fetchSource){
  globalThis.location=new URL('https://recap.example/');
  t.after(()=>{delete globalThis.location});
  t.mock.method(globalThis,'fetch',fetchSource);
}

test('hosted recap reads the pinned public catalog without sending user data',async t=>{
  const rows=[{land:'tschechien',id:4,kennzeichen:'XX',ort:'Teststadt'}];
  hosted(t,async (url,options)=>{
    assert.match(url,/^https:\/\/raw\.githubusercontent\.com\/DerWahreManni\/DerWahreManni\.github\.io\/[a-f0-9]{40}\/fehlende-kennzeichen-druckvorlage\.html$/);
    assert.match(options.integrity,/^sha256-[A-Za-z0-9+/]{43}=$/);
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.equal(options.body,undefined);
    return new Response('<script>throw Error()</script><script id="plateMapping" type="application/json">'+JSON.stringify(rows)+'</script>');
  });
  assert.deepEqual(await loadCatalog(),rows);
});

test('unavailable or invalid public data leaves the manual import available',async t=>{
  const responses=[
    new Response('Error',{status:503}),
    new Response('<html>Unexpected document</html>'),
    new Response('<script id="plateMapping" type="application/json">[{}]</script>')
  ];
  hosted(t,async ()=>{
    if(!responses.length)throw new TypeError('Network error');
    return responses.shift();
  });
  for(let i=0;i<4;i++)assert.deepEqual(await loadCatalog(),[]);
});
