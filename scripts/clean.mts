import { rm } from 'node:fs/promises';

const outputs = process.argv[2] === '--dist-only' ? ['dist'] : ['dist', 'coverage'];

await Promise.all(outputs.map((output) =>
  rm(new URL(`../${output}`, import.meta.url), { recursive: true, force: true }),
));
