import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const targets = ['app', 'components', 'lib', 'hooks', 'e2e/support', 'e2e/tests', 'docs', 'README.md', 'AGENTS.md', 'DESIGN.md'];
const forbidden = /[\u2013\u2014\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D]/u;
let failures = 0;
async function inspect(relative) {
  const absolute = path.join(root, relative);
  const entries = await readdir(absolute, { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOTDIR') return null;
    throw error;
  });
  if (entries) {
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      await inspect(path.join(relative, entry.name));
    }
    return;
  }
  const contents = await readFile(absolute, 'utf8');
  contents.split(/\r?\n/u).forEach((line, index) => {
    const match = forbidden.exec(line);
    if (!match) return;
    failures++;
    console.error(`${relative}:${index + 1}: forbidden U+${match[0].codePointAt(0).toString(16).toUpperCase()}`);
  });
}
for (const target of targets) await inspect(target);
// A project may also define instructions for another coding tool.
try { await readFile(path.join(root, 'CLAUDE.md')); await inspect('CLAUDE.md'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
if (failures) process.exitCode = 1;
else console.log('Text check passed.');
