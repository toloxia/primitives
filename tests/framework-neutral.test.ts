import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { announce, __resetAnnouncerForTests } from '@primitives/announce/announce';
import { isTabbable, getTabbableElements, getFirstTabbable, getLastTabbable } from '@primitives/focus/tabbable';
import { lockScroll, __scrollLockCountForTests } from '@primitives/dom/scroll-lock';

describe('architecture: framework-neutral', () => {
  const srcRoot = join(import.meta.dirname, '..', 'src');
  function* walk(dir: string): Generator<string> {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) yield* walk(full);
      else if (/\.(ts|tsx|mts)$/.test(entry)) yield full;
    }
  }

  it('never imports a framework or a styled layer', () => {
    const banned = /from ['"](react|react-dom|next|@toloxia\/ui|@toloxia\/design-system)['"]/;
    const offenders = [...walk(srcRoot)].filter((file) => banned.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('ships no "use client" directive (React is not this layer)', () => {
    const bannered = [...walk(srcRoot)].filter((file) =>
      readFileSync(file, 'utf8').startsWith('"use client"'),
    );
    expect(bannered).toEqual([]);
  });
});

describe('announce', () => {
  afterEach(() => __resetAnnouncerForTests());

  it('creates a persistent polite live region and announces text', async () => {
    announce('3 files uploaded');
    await vi.waitFor(() => {
      const region = document.querySelector('[data-toloxia-announcer="polite"]');
      expect(region).not.toBeNull();
      expect(region!.getAttribute('aria-live')).toBe('polite');
      expect(region!.textContent).toBe('3 files uploaded');
    });
  });

  it('keeps polite and assertive regions separate', async () => {
    announce('saved', { politeness: 'polite' });
    announce('failed', { politeness: 'assertive' });
    await vi.waitFor(() => {
      expect(document.querySelector('[data-toloxia-announcer="assertive"]')!.textContent).toBe('failed');
    });
    expect(document.querySelectorAll('[data-toloxia-announcer]').length).toBe(2);
  });
});

describe('tabbable', () => {
  function mount(html: string): HTMLElement {
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.append(container);
    return container;
  }

  it('treats enabled controls as tabbable and disabled/hidden as not', () => {
    const c = mount(`<button id="a"></button><button id="b" disabled></button><a id="c" href="#"></a><input id="d" tabindex="-1">`);
    expect(isTabbable(c.querySelector('#a')!)).toBe(true);
    expect(isTabbable(c.querySelector('#b')!)).toBe(false);
    expect(isTabbable(c.querySelector('#c')!)).toBe(true);
    expect(isTabbable(c.querySelector('#d')!)).toBe(false);
    c.remove();
  });

  it('returns tabbables in DOM order with first/last accessors', () => {
    const c = mount(`<button id="a"></button><input id="b"><span id="x"></span>`);
    const list = getTabbableElements(c);
    expect(list.map((el) => el.id)).toEqual(['a', 'b']);
    expect(getFirstTabbable(c)!.id).toBe('a');
    expect(getLastTabbable(c)!.id).toBe('b');
    c.remove();
  });
});

describe('lockScroll', () => {
  it('reference-counts nested locks and restores styles on release', () => {
    const before = document.documentElement.style.overflow;
    const releaseA = lockScroll();
    const releaseB = lockScroll();
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(__scrollLockCountForTests()).toBe(2);
    releaseA();
    expect(document.documentElement.style.overflow).toBe('hidden');
    releaseB();
    expect(__scrollLockCountForTests()).toBe(0);
    expect(document.documentElement.style.overflow).toBe(before);
  });

  it('is idempotent per release handle', () => {
    const release = lockScroll();
    release();
    release();
    expect(__scrollLockCountForTests()).toBe(0);
  });
});
