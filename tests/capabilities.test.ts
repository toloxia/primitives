import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  supportsNativeDialog,
  supportsPopover,
  supportsAnchorPositioning,
  supportsCustomizableSelect,
  supportsInterestInvokers,
  supportsAriaNotify,
  supportsScrollbarGutter,
} from '@primitives/dom/capabilities';

const ALL = [
  ['supportsNativeDialog', supportsNativeDialog],
  ['supportsPopover', supportsPopover],
  ['supportsAnchorPositioning', supportsAnchorPositioning],
  ['supportsCustomizableSelect', supportsCustomizableSelect],
  ['supportsInterestInvokers', supportsInterestInvokers],
  ['supportsAriaNotify', supportsAriaNotify],
  ['supportsScrollbarGutter', supportsScrollbarGutter],
] as const;

describe('capability detection', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('every predicate returns a boolean and never throws', () => {
    for (const [name, fn] of ALL) {
      expect(typeof fn(), name).toBe('boolean');
    }
  });

  it('reports anchor positioning from CSS.supports', () => {
    const css = { supports: (prop: string) => prop === 'position-anchor' };
    vi.stubGlobal('CSS', css);
    expect(supportsAnchorPositioning()).toBe(true);
    expect(supportsCustomizableSelect()).toBe(false);
  });

  it('reports popover from the element prototype', () => {
    const proto = window.HTMLElement.prototype as unknown as Record<string, unknown>;
    const hadPopover = 'popover' in proto;
    const hadToggle = 'togglePopover' in proto;
    Object.defineProperty(proto, 'popover', { configurable: true, value: '' });
    proto.togglePopover = () => {};
    try {
      expect(supportsPopover()).toBe(true);
    } finally {
      if (!hadPopover) delete (proto as Record<string, unknown>).popover;
      if (!hadToggle) delete proto.togglePopover;
    }
  });

  it('reports ariaNotify only when the method exists', () => {
    expect(supportsAriaNotify()).toBe(
      typeof (window.HTMLElement.prototype as { ariaNotify?: unknown }).ariaNotify === 'function',
    );
  });
});
