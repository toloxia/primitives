// @vitest-environment node
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';

describe('package side effects', () => {
  it('keeps the automatic entry and its element binding in a consumer bundle', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'tlx-package-'));
    try {
      const pkg = join(dir, 'node_modules', '@toloxia-beta', 'primitives');
      mkdirSync(join(pkg, 'dist', 'components'), { recursive: true });
      mkdirSync(join(pkg, 'dist', 'elements'), { recursive: true });
      writeFileSync(join(pkg, 'package.json'), readFileSync(new URL('../../package.json', import.meta.url)));
      writeFileSync(join(pkg, 'dist', 'components', 'auto.js'), "import '../elements/index.js'; globalThis.autoBound = true;");
      writeFileSync(join(pkg, 'dist', 'elements', 'index.js'), 'globalThis.elementsBound = true;');
      const result = await build({
        stdin: { contents: "import '@toloxia-beta/primitives/components/auto';", resolveDir: dir },
        bundle: true,
        write: false,
        format: 'esm',
        logLevel: 'silent',
      });
      expect(result.outputFiles[0]!.text).toContain('autoBound');
      expect(result.outputFiles[0]!.text).toContain('elementsBound');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
