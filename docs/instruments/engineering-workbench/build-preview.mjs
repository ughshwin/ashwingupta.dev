import {readFile,writeFile} from 'node:fs/promises';
const path = name => new URL(name, import.meta.url);
const read = name => readFile(path(name), 'utf8');
const font = await readFile(path('../../../public/fonts/geist-latin-wght-normal.woff2'));
const css = (await read('preview.css')).replace('../../../public/fonts/geist-latin-wght-normal.woff2', 'data:font/woff2;base64,'+font.toString('base64'));
let html = (await read('template.html'))
  .replace(/<p class="catalog-note">[^<]*<\/p>/,'')
  .replace('<link rel="stylesheet" href="preview.css">',()=>'<style>'+css+'</style>');
for (const name of ['corridor-preview.js','preview.js']) {
  const source = await read(name);
  if (/<\/script/i.test(source)) throw new Error('Inline script terminator');
  html = html.replace('<script src="'+name+'"></script>',()=>'<script>'+source+'</script>');
}
await writeFile(path('Engineering-Instruments.html'),html);
