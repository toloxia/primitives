// @vitest-environment node
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

import { buildCdn } from '../../scripts/buildCdn.mts';

describe('CDN assets', () => {
  it('builds standalone CSS and initializes authored elements and behaviors', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'tlx-cdn-'));
    try {
      await buildCdn(dir);
      const script = await readFile(join(dir, 'auto.js'), 'utf8');
      const css = await readFile(join(dir, 'style.css'), 'utf8');
      expect(css).not.toMatch(/@import\s/);
      expect(css).toContain('@layer toloxia.tokens');
      const dom = new JSDOM(`<!doctype html><html><body>
        <tlx-tabs aria-label="Views">
          <tlx-button role="tab" data-panel="first" aria-selected="true">First</tlx-button>
          <tlx-button role="tab" data-panel="second">Second</tlx-button>
        </tlx-tabs>
        <tlx-tab-panel id="first">First panel</tlx-tab-panel>
        <tlx-tab-panel id="second" hidden>Second panel</tlx-tab-panel>
      </body></html>`, { runScripts: 'dangerously' });
      try {
        dom.window.eval(script);
        if (dom.window.document.readyState === 'loading') {
          await new Promise<void>((done) => dom.window.document.addEventListener('DOMContentLoaded', () => done(), { once: true }));
        }
        const tabs = dom.window.document.querySelectorAll<HTMLButtonElement>('tlx-tabs button[role="tab"]');
        expect(tabs).toHaveLength(2);
        tabs[1]!.click();
        expect(tabs[1]!.getAttribute('aria-selected')).toBe('true');
        expect(dom.window.document.getElementById('second')!.hidden).toBe(false);
      } finally {
        dom.window.close();
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
