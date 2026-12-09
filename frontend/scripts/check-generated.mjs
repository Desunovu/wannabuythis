import { readFileSync, rmSync, renameSync } from 'node:fs';

const actual = readFileSync(new URL('../src/api/schema.d.ts', import.meta.url), 'utf8');
const generated = readFileSync(new URL('../src/api/schema.check.d.ts', import.meta.url), 'utf8');
rmSync(new URL('../src/api/schema.check.d.ts', import.meta.url));
if (actual !== generated) {
  console.error('Generated API types are out of date. Run npm run generate:api.');
  process.exitCode = 1;
}
