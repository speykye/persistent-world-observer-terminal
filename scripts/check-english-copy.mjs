import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';

const projectRoot = resolve(import.meta.dirname, '..');
const ignoredDirectories = new Set(['.git', '.angular', 'coverage', 'dist', 'node_modules', 'out-tsc']);
const textExtensions = new Set(['.html', '.ts', '.scss', '.json', '.md', '.yml', '.yaml']);
const cjkPattern = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u;
const violations = [];

async function scan(path) {
  const metadata = await stat(path);
  if (metadata.isDirectory()) {
    for (const child of await readdir(path)) {
      if (!ignoredDirectories.has(child)) {
        await scan(join(path, child));
      }
    }
    return;
  }

  if (!textExtensions.has(extname(path))) return;
  const content = await readFile(path, 'utf8');
  content.split(/\r?\n/u).forEach((line, index) => {
    if (cjkPattern.test(line)) {
      violations.push(`${relative(projectRoot, path)}:${index + 1}: ${line.trim()}`);
    }
  });
}

await scan(projectRoot);

if (violations.length > 0) {
  console.error('Non-English CJK copy detected:\n' + violations.join('\n'));
  process.exitCode = 1;
} else {
  console.log('English copy check passed.');
}
