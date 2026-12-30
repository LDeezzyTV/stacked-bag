// node tools/ready.mjs  run this before you push: copies the rules to the score server, makes browsers fetch the new files, and runs the tests
import { copyFileSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const at = f => new URL('../' + f, import.meta.url);
// Every file has to at least be real code before it goes out
for (const f of readdirSync(at('js/')).filter(f => f.endsWith('.js'))) { const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: readFileSync(at('js/' + f)) }); if (r.status) { console.error('BROKEN: js/' + f + '\n' + r.stderr); process.exit(1) } }
for (const f of ['rules.js', 'trio.js']) copyFileSync(at('js/' + f), at('supabase/functions/score/' + f));
const page = readFileSync(at('index.html'), 'utf8'), b = +page.match(/\?b=(\d+)/)[1] + 1;
writeFileSync(at('index.html'), page.replace(/\?b=\d+/g, '?b=' + b));
await import('./test.mjs'); console.log('ready to push, build ' + b);
