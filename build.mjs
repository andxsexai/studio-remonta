import { readFileSync, mkdirSync, copyFileSync, statSync, readdirSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import assert from 'node:assert/strict';

const source = file => readFileSync(file, 'utf8');
const html = source('index.html');
const origin = 'https://studioremonta.ru/';
const files = ['index.html', 'style.css', 'studio.js', 'space.js', 'sitemap.xml', 'robots.txt'];
const assets = readdirSync('assets').filter(name => /^(?:[a-z0-9-]+\.(?:woff2|svg|webp|jpg|mp4)|OFL\.txt)$/.test(name));
const manifest = [...files, ...assets.map(name => 'assets/' + name)];
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(ids.length, new Set(ids).size, 'Повторяющийся id');
assert.equal(html.match(/<h1\b/g)?.length, 1);
for (const [,id] of html.matchAll(/(?:href="#|data-open=")([^"]+)"/g)) assert(ids.includes(id), id);
for (const [,url] of html.matchAll(/(?:href|src|poster)="([^"]+)"/g)) {
  if (/^(?:tel|sms):/.test(url)) assert(url.endsWith(':+79775837061'), url);
  else if (!/^(?:#|https:)/.test(url)) assert(manifest.includes(url.split('?')[0]), url);
}
for (const [,path] of (source('style.css')+html).matchAll(/(assets\/[\w.-]+\.(?:webp|woff2|mp4|jpg|svg))/g)) assert(manifest.includes(path),path);
for (const [,file] of source('studio.js').split('const projects=')[1].split('let projectIndex')[0].matchAll(/\['([\w-]+)','/g)) assert(assets.includes(file+'.webp'),file);
for (const [,pair] of html.matchAll(/data-pair="(\w+)"/g)) for (const suffix of ['','-before']) assert(assets.includes(pair+suffix+'.webp'));
for (const file of manifest) assert(statSync(file).size>0, file);
assert(html.includes('rel="canonical" href="'+origin+'"'));
assert(source('sitemap.xml').includes('<loc>'+origin+'</loc>'));
assert(source('robots.txt').includes(origin+'sitemap.xml'));
console.log('Проверено файлов:',manifest.length);
if (process.argv.includes('--check')) process.exit(0);

// Assemble a fresh, allowlisted archive. Never include project history or local settings.
mkdirSync('dist',{recursive:true});
const out=mkdtempSync('dist/site-');
mkdirSync(join(out,'assets'));
for (const file of manifest) copyFileSync(file,join(out,file));
const archive = resolve(out+'.zip');
execFileSync('zip',['-q','-X',archive,...manifest],{cwd:out});
console.log(archive);
