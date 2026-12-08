import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export async function buildCdn(outdir = resolve(root, 'dist/cdn')): Promise<void> {
  await mkdir(outdir, { recursive: true });
  await Promise.all([
    build({
      absWorkingDir: root,
      entryPoints: ['src/components/auto.ts'],
      outfile: resolve(outdir, 'auto.js'),
      bundle: true,
      format: 'esm',
      platform: 'browser',
      target: 'es2022',
      minify: true,
      // The package's sideEffects list names emitted files, not these sources.
      ignoreAnnotations: true,
      legalComments: 'inline',
    }),
    build({
      absWorkingDir: root,
      entryPoints: ['style/index.css'],
      outfile: resolve(outdir, 'style.css'),
      bundle: true,
      minify: true,
      legalComments: 'inline',
    }),
  ]);
}

if (process.argv[1] !== undefined && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await buildCdn();
  console.info('built CDN assets in dist/cdn/');
}
