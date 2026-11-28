import fs from 'node:fs';
import assert from 'node:assert/strict';
import { contentFacts } from './portfolio-data.mjs';
import { resolveReferences } from '../src/content/portfolio/references.mjs';

assert.ok(contentFacts.previousEmployment?.end,'A previous completed employment record is required by the reading guide');
const template=fs.readFileSync('src/content/portfolio/discovery/llms.template.md','utf8');
const output=resolveReferences(template,contentFacts);
if(process.argv.includes('--check'))assert.equal(fs.readFileSync('public/llms.txt','utf8').replace(/\r\n/g,'\n'),output.replace(/\r\n/g,'\n'),'Reading-guide drift: run npm run sync:seo');
else fs.writeFileSync('public/llms.txt',output);
console.log('Reading guide matches canonical portfolio facts.');
