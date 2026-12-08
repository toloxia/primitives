import { describe, expect, it } from 'vitest';

import { initComponents } from '@primitives/components';
import { initSwitches } from '@primitives/components/switch';

describe('subtree initialization', () => {
  it('binds a matching root and its descendants once', () => {
    document.body.innerHTML = '<button data-tlx-toggle aria-pressed="false">Root</button><div><button data-tlx-toggle aria-pressed="false">Child</button></div>';
    const root = document.createElement('section');
    while (document.body.firstChild) root.append(document.body.firstChild);
    document.body.append(root);
    const button = root.querySelector<HTMLElement>('[data-tlx-toggle]')!;
    initComponents(button);
    initComponents(root);
    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    const child = root.querySelectorAll<HTMLElement>('[data-tlx-toggle]')[1]!;
    child.click();
    expect(child.getAttribute('aria-pressed')).toBe('true');
  });

  it('binds a matching native input passed as root', () => {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.setAttribute('data-tlx-switch', '');
    document.body.append(input);
    initSwitches(input);
    expect(input.dataset.tlxSwitchBound).toBe('true');
  });
});
