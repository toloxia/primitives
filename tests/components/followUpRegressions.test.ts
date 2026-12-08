import { describe, expect, it } from 'vitest';

import { initComponents } from '@primitives/components/index';
import { initTabs } from '@primitives/components/tabs';
import { initToggles } from '@primitives/components/toggle';
import { initToolbars } from '@primitives/components/toolbar';
import { bindTriggerToggle } from '@primitives/components/shared';

describe('interaction regressions', () => {
  it('does not activate an aria-disabled standalone toggle', () => {
    document.body.innerHTML = '<button data-tlx-toggle aria-disabled="true" aria-pressed="false">Bold</button>';
    initToggles();
    const button = document.querySelector('button')!;
    let changes = 0;
    button.addEventListener('tlx:change', () => changes++);
    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(changes).toBe(0);
  });

  it('keeps custom tabindex controls in toolbar navigation after initialization', () => {
    document.body.innerHTML = '<div role="toolbar" data-tlx-toolbar><button>First</button><div role="button" tabindex="0">Second</div></div>';
    initToolbars();
    const first = document.querySelector('button')!;
    const second = document.querySelector('[role="button"]')!;
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(second);
    second.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(second);
  });

  it('skips a native disabled tab and chooses an enabled initial tab', () => {
    document.body.innerHTML = '<div role="tablist" data-tlx-tabs><button role="tab" disabled>Disabled</button><button role="tab">First</button><button role="tab">Last</button></div>';
    initTabs();
    const tabs = document.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    expect(tabs[1]!.getAttribute('aria-selected')).toBe('true');
    tabs[1]!.focus();
    tabs[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(document.activeElement).toBe(tabs[2]);
  });

  it('includes a generated select trigger in the toolbar tab stop', () => {
    document.body.innerHTML = '<div role="toolbar" data-tlx-toolbar><button>Bold</button><tlx-select aria-label="Size"><tlx-option value="m">Medium</tlx-option></tlx-select></div>';
    initComponents();
    const trigger = document.querySelector('[data-tlx-select-trigger]')!;
    expect(trigger.getAttribute('tabindex')).toBe('-1');
  });

  it('opens again after a trigger closes an open panel on click', () => {
    const trigger = document.createElement('button');
    const panel = document.createElement('div');
    let open = true;
    panel.matches = (selector) => selector === ':popover-open' && open;
    panel.showPopover = () => { open = true; };
    panel.hidePopover = () => { open = false; };
    bindTriggerToggle(trigger, panel);
    trigger.dispatchEvent(new Event('pointerdown'));
    trigger.click();
    expect(open).toBe(false);
    trigger.click();
    expect(open).toBe(true);
  });

  it('opens after a pointer press was cancelled during light dismissal', () => {
    const trigger = document.createElement('button');
    const panel = document.createElement('div');
    let open = true;
    panel.matches = (selector) => selector === ':popover-open' && open;
    panel.showPopover = () => { open = true; };
    panel.hidePopover = () => { open = false; };
    bindTriggerToggle(trigger, panel);
    trigger.dispatchEvent(new Event('pointerdown'));
    open = false;
    trigger.dispatchEvent(new Event('pointercancel'));
    trigger.click();
    expect(open).toBe(true);
  });

  it('does not override keys already handled by a nested control', () => {
    document.body.innerHTML = '<div role="toolbar" data-tlx-toolbar><button>First</button><button>Second</button></div>';
    initToolbars();
    const buttons = document.querySelectorAll('button');
    buttons[0]!.focus();
    buttons[0]!.addEventListener('keydown', (event) => event.preventDefault());
    buttons[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(buttons[0]);
  });
});
