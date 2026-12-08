// @vitest-environment node
import { describe, expect, it } from 'vitest';

import * as components from '@primitives/components';
import { initTlxElements } from '@primitives/elements';

describe('server-side imports and initialization', () => {
  it('imports the automatic entry without a document', async () => {
    await expect(import('@primitives/components/auto')).resolves.toBeDefined();
  });

  it('allows every initializer to run without a document', () => {
    for (const [name, value] of Object.entries(components)) {
      if (name.startsWith('init') && typeof value === 'function') {
        expect(() => value(), name).not.toThrow();
      }
    }
    expect(() => initTlxElements()).not.toThrow();
  });
});
