import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crc32} from 'node:zlib';
import {pngArchive} from './archive.js';

test('ZIP rejects missing graphics and invalid deck sizes', async () => {
  const image = new Blob(['image'], {type:'image/png'});
  await assert.rejects(pngArchive([]), RangeError);
  await assert.rejects(pngArchive(Array(35).fill(image)), RangeError);
  await assert.rejects(pngArchive([image, null]), TypeError);
  await assert.rejects(pngArchive([new Blob()]), TypeError);
});

for (const count of [1, 8, 34]) {
  test(`ZIP preserves the order and bytes of ${count} uncompressed graphics`, async () => {
    const images = Array.from({length:count}, (_,i) => Buffer.alloc(65537 + i, 255 - i));
    const file = await pngArchive(images.map(data => new Blob([data], {type:'image/png'})));
    assert.equal(file.type, 'application/zip');
    const zip = Buffer.from(await file.arrayBuffer());
    const end = zip.length - 22;
    assert.equal(zip.readUInt32LE(end), 0x06054b50);
    assert.equal(zip.readUInt16LE(end + 10), count);
    let cursor = zip.readUInt32LE(end + 16);
    assert.equal(cursor + zip.readUInt32LE(end + 12), end);
    for (const [i, expected] of images.entries()) {
      assert.equal(zip.readUInt32LE(cursor), 0x02014b50);
      const local = zip.readUInt32LE(cursor + 42);
      assert.equal(zip.readUInt32LE(local), 0x04034b50);
      for (const start of [cursor + 10, local + 8]) {
        assert.equal(zip.readUInt16LE(start), 0);
        assert.equal(zip.readUInt32LE(start + 6), crc32(expected));
        assert.equal(zip.readUInt32LE(start + 10), expected.length);
        assert.equal(zip.readUInt32LE(start + 14), expected.length);
      }
      const length = zip.readUInt16LE(cursor + 28);
      const name = `kennzeichen-${i<9?'0':''}${i + 1}.png`;
      assert.equal(zip.toString('utf8', cursor + 46, cursor + 46 + length), name);
      assert.equal(zip.toString('utf8', local + 30, local + 30 + zip.readUInt16LE(local + 26)), name);
      const data = local + 30 + length + zip.readUInt16LE(local + 28);
      assert.deepEqual(zip.subarray(data, data + expected.length), expected);
      cursor += 46 + length + zip.readUInt16LE(cursor + 30) + zip.readUInt16LE(cursor + 32);
    }
    assert.equal(cursor, end);
  });
}
