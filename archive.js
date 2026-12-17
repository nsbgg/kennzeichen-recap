// ZIP stores each PNG as-is. The table keeps CRC calculation linear in the image size.
const crcTable = Uint32Array.from({length:256}, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
  return n;
});

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return ~crc;
}

function entryHeader(name, size, crc, offset) {
  const directory = offset !== undefined;
  const header = new DataView(new ArrayBuffer(directory ? 46 : 30));
  header.setUint32(0, directory ? 0x02014b50 : 0x04034b50, true);
  if (directory) {
    header.setUint16(4, 20, true); // ZIP 2.0 creator
    header.setUint32(42, offset, true);
  }
  // Both headers share the fields from "version needed" through "name length".
  const base = directory ? 6 : 4;
  header.setUint16(base, 10, true);
  header.setUint16(base + 8, 0x21, true); // 1980-01-01, first valid DOS date
  header.setUint32(base + 10, crc, true);
  header.setUint32(base + 14, size, true);
  header.setUint32(base + 18, size, true);
  header.setUint16(base + 22, name.length, true);
  return header;
}

// Match gallery numbers to the PNG filenames and preserve their order in file browsers.
export const posterNumber=index=>String(index+1).padStart(2,'0');

export async function pngArchive(blobs) {
  // Eight regular posters plus at most one for each of the 26 regional catalogs.
  if (!Array.isArray(blobs) || blobs.length < 1 || blobs.length > 34) {
    throw new RangeError('Ungültige Anzahl an Recap-Grafiken.');
  }
  // Freeze the export order before the first asynchronous read.
  const images = [...blobs];
  if (images.some(image => !(image instanceof Blob) || !image.size)) {
    throw new TypeError('Eine Grafik fehlt oder ist leer.');
  }
  const files = [], directory = [];
  let offset = 0, directorySize = 0;
  for (const [i, image] of images.entries()) {
    const name = `kennzeichen-${posterNumber(i)}.png`;
    const crc = crc32(new Uint8Array(await image.arrayBuffer()));
    const local = entryHeader(name, image.size, crc);
    const entry = entryHeader(name, image.size, crc, offset);
    files.push(local, name, image);
    directory.push(entry, name);
    offset += local.byteLength + name.length + image.size;
    directorySize += entry.byteLength + name.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, images.length, true);
  end.setUint16(10, images.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...files, ...directory, end], {type:'application/zip'});
}
