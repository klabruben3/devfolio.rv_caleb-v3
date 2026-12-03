import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
const approved = 'cv/Ruben_Caleb_Software_Engineering_CV_Public.pdf';
// Updating this digest requires review of the replacement PDF's text and links.
const approvedHash = '5fbe8b4b235aa093e6a76ee252ba96d8afafaa3a730d8b28e2b19c6961d008d4';
const legacy = ['AI-FullStack', 'Frontend-React', 'FullStack-Software-Developer', 'Junior-FullStack']
  .map(variant => 'Ruben-Caleb-CV-' + variant + '.pdf');

async function files(directory) {
  if (directory instanceof URL) directory = fileURLToPath(directory);
  const entries = await fs.readdir(directory, {withFileTypes: true});
  return (await Promise.all(entries.map(async entry => {
    const location = path.join(directory, entry.name);
    assert.ok(!entry.isSymbolicLink(), 'Public/source assets must not link to private files');
    return entry.isDirectory() ? files(location) : [location];
  }))).flat();
}

test('public assets contain only the approved public CV PDF', async () => {
  const publicRoot = fileURLToPath(new URL('public/', root));
  const pdfs = (await files(publicRoot)).filter(file => /\.pdf$/i.test(file))
    .map(file => path.relative(publicRoot, file).split(path.sep).join('/')).sort();
  assert.deepEqual(pdfs, [approved], 'Private or unreviewed PDFs must never enter public assets');
});

test('the approved filename still contains the reviewed public-safe PDF bytes', async () => {
  const bytes = await fs.readFile(new URL('public/' + approved, root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), approvedHash);
});

test('current page and component sources do not link to archived CVs', async () => {
  const sources = [];
  for (const directory of ['app', 'components']) {
    for (const file of await files(new URL(directory + '/', root))) {
      if (/\.[jt]sx?$/.test(file)) sources.push(await fs.readFile(file, 'utf8'));
    }
  }
  sources.push(await fs.readFile(new URL('data.ts', root), 'utf8'));
  for (const name of legacy) assert.ok(!sources.some(source => source.includes(name)), 'UI contains an archived CV reference');
  assert.ok(sources.some(source => source.includes('/' + approved)), 'Keep the public download visible');
});
