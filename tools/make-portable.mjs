// Makes the web export work when served from any sub-path (e.g. a claude.ai artifact):
// - file references go through window.__PULSE_BASE__ (the page's folder), set at boot;
// - the router path is reset to "/" so routes match;
// - "_expo" and "_*.js" are renamed, because some hosts reserve names starting with "_".
import { cpSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const src = 'dist', out = 'dist-portable';
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });
rmSync(join(out, 'metadata.json'), { force: true });
renameSync(join(out, '_expo'), join(out, 'xpo'));
const jsDir = join(out, 'xpo/static/js/web');
const renames = {};
for (const f of readdirSync(jsDir)) if (f.startsWith('_')) { const n = 'u' + f.replace(/^_+/, ''); renameSync(join(jsDir, f), join(jsDir, n)); renames[f] = n; }
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const fixNames = (s) => { for (const [a, b] of Object.entries(renames)) s = s.replaceAll('web/' + a, 'web/' + b); return s; };
for (const f of walk(out).filter((f) => f.endsWith('.js'))) {
  let s = readFileSync(f, 'utf8');
  s = fixNames(s).replaceAll('"/_expo/', 'window.__PULSE_BASE__+"xpo/').replaceAll('"/assets/', 'window.__PULSE_BASE__+"assets/');
  writeFileSync(f, s);
}
const boot = `<script>(function(){var d=location.pathname.replace(/[^/]*$/,'');window.__PULSE_BASE__=d;document.write('<base href="'+d+'">');try{history.replaceState(null,'','/'+location.hash)}catch(e){}})();</script>`;
let html = readFileSync(join(out, 'index.html'), 'utf8');
html = fixNames(html).replace('<head>', '<head>' + boot).replaceAll('src="/_expo/', 'src="xpo/').replace('href="/favicon.ico"', 'href="favicon.ico"').replace('<html lang="en">', '<html lang="fr">');
writeFileSync(join(out, 'index.html'), html);
// drop font weights the app never loads
for (const f of walk(join(out, 'assets/node_modules/@expo-google-fonts'))) if (!/(Sora_(700Bold|600SemiBold)|Inter_(400Regular|500Medium|600SemiBold))\./.test(f)) rmSync(f);
console.log('ok', walk(out).length, 'files');
