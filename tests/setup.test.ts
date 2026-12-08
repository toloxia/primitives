import { afterEach, describe, expect, it, vi } from 'vitest';

import { setup } from '@primitives/setup';

describe('setup', () => {
  afterEach(() => {
    setup({ theme: 'light' });
    vi.unstubAllGlobals();
    const root = document.documentElement;
    for (const name of [
      'data-tlx-theme',
      'data-tlx-theme-mode',
      'data-tlx-no-autoinit',
    ]) {
      root.removeAttribute(name);
    }
    for (const name of [
      'color-scheme',
      '--tlx-toast-block-start',
      '--tlx-toast-block-end',
      '--tlx-toast-inline-start',
      '--tlx-toast-inline-end',
    ]) {
      root.style.removeProperty(name);
    }
  });

  it('writes the theme contract on the document element', () => {
    setup({ theme: 'dark' });
    const root = document.documentElement;
    expect(root.getAttribute('data-tlx-theme')).toBe('dark');
    expect(root.getAttribute('data-tlx-theme-mode')).toBe('dark');
    expect(root.style.getPropertyValue('color-scheme')).toBe('dark');
  });

  it('auto resolves the concrete mode from the media query when present', () => {
    // jsdom has no matchMedia: auto falls back to light without throwing.
    setup({ theme: 'auto' });
    expect(document.documentElement.getAttribute('data-tlx-theme')).toBe('auto');
    expect(document.documentElement.getAttribute('data-tlx-theme-mode')).toBe('light');
  });

  it('maps the toast corner onto inset custom properties', () => {
    setup({ position: 'top-left' });
    const style = document.documentElement.style;
    expect(style.getPropertyValue('--tlx-toast-block-start')).toBe('16px');
    expect(style.getPropertyValue('--tlx-toast-block-end')).toBe('auto');
    expect(style.getPropertyValue('--tlx-toast-inline-start')).toBe('16px');
    expect(style.getPropertyValue('--tlx-toast-inline-end')).toBe('auto');
  });

  it('autoInit false leaves the skip marker for the load-time pass', () => {
    setup({ autoInit: false });
    expect(document.documentElement.hasAttribute('data-tlx-no-autoinit')).toBe(true);
  });

  it('stops following system changes when a fixed theme is selected', () => {
    const media = new EventTarget() as MediaQueryList;
    Object.defineProperty(media, 'matches', { value: false, writable: true });
    vi.stubGlobal('matchMedia', () => media);
    setup({ theme: 'auto' });
    setup({ theme: 'dark' });
    media.dispatchEvent(new Event('change'));
    expect(document.documentElement.getAttribute('data-tlx-theme-mode')).toBe('dark');
  });

  it('can re-enable the automatic initialization marker', () => {
    setup({ autoInit: false });
    setup({ autoInit: true });
    expect(document.documentElement.hasAttribute('data-tlx-no-autoinit')).toBe(false);
  });
});
