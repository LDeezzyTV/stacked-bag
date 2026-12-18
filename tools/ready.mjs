// node tools/ready.mjs  run this before you push: copies the rules to the score server, makes browsers fetch the new files, and runs the tests
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
const at = f => new URL('../' + f, import.meta.url);
copyFileSync(at('js/rules.js'), at('supabase/functions/score/rules.js'));
const page = readFileSync(at('index.html'), 'utf8'), b = +page.match(/\?b=(\d+)/)[1] + 1;
writeFileSync(at('index.html'), page.replace(/\?b=\d+/g, '?b=' + b));
await import('./test.mjs'); console.log('ready to push, build ' + b);
