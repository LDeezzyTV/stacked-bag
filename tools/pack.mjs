// node tools/pack.mjs  makes dist/stacked-bag.zip, ready to upload to itch.io, CrazyGames or Poki.
// Accounts and online leaderboards are left out, so the game never contacts another site. Scores save in the browser.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { deflateRawSync, crc32 } from 'node:zlib';
const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root));
const all = d => readdirSync(new URL(d, root), { withFileTypes: true }).flatMap(e => e.isDirectory() ? all(`${d}${e.name}/`) : d + e.name);
const page = read('index.html').toString().replace(/\?b=\d+/g, '').replace('<html ', '<html data-portal="1" ')
  .replace(/^<(meta (property="og|name="(twitter|claude))|link rel="(manifest|apple)).*\n/gm, '').replace(/,"\.\/js\/[^"]+":"[^"]+"/g, '');
const files = [['index.html', Buffer.from(page)], ...[...all('css/'), ...all('fonts/'), ...all('js/'), ...all('vendor/').filter(f => !/supabase/i.test(f)), 'img/faces.webp', 'img/icon-192.png'].map(f => [f, read(f)])];
const bad = files.filter(([f, b]) => /\.(html|css)$/.test(f) && /(src|href|url)\s*[=(]\s*["']?(https?:|\/)/.test(b)); if (bad.length) throw Error('Not a relative path in ' + bad.map(f => f[0]));
const body = [], list = []; let at = 0;
for (const [name, data] of files) {
  const n = Buffer.from(name), z = deflateRawSync(data, { level: 9 }), h = Buffer.alloc(26);
  h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2); h.writeUInt16LE(8, 4); h.writeUInt16LE(0x21, 8); h.writeUInt32LE(crc32(data), 10); h.writeUInt32LE(z.length, 14); h.writeUInt32LE(data.length, 18); h.writeUInt16LE(n.length, 22);
  const tail = Buffer.alloc(14); tail.writeUInt32LE(at, 10); body.push(Buffer.from('PK\x03\x04'), h, n, z); list.push(Buffer.from('PK\x01\x02\x14\x00'), h, tail, n); at += 30 + n.length + z.length;
}
const dir = Buffer.concat(list), end = Buffer.alloc(22); end.write('PK\x05\x06'); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
mkdirSync(new URL('dist/', root), { recursive: true }); writeFileSync(new URL('dist/stacked-bag.zip', root), Buffer.concat([...body, dir, end]));
console.log(`dist/stacked-bag.zip: ${files.length} files, ${((at + dir.length) / 1048576).toFixed(2)} MB`);
