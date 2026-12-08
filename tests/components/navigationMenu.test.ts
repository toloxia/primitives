import { afterEach, describe, expect, it, vi } from 'vitest';

import { initNavigationMenus } from '@primitives/components/navigationMenu';

function fixture(href = '#products'): { trigger: HTMLElement; panel: HTMLElement } {
  document.body.innerHTML = `
    <nav aria-label="Main">
      <ul data-tlx-navigation-menu>
        <li>
          <a href="${href}" data-tlx-nav-trigger popovertarget="nav-panel"
             aria-haspopup="true" aria-expanded="false">Products</a>
          <div id="nav-panel" popover><a href="/atlas">Atlas</a></div>
        </li>
      </ul>
    </nav>
  `;
  return {
    trigger: document.querySelector<HTMLElement>('[data-tlx-nav-trigger]')!,
    panel: document.getElementById('nav-panel')!,
  };
}

/** jsdom has no popover engine: fake the open state, then fire the toggle. */
function setPanelOpen(panel: HTMLElement, open: boolean): void {
  Object.defineProperty(panel, 'matches', { value: () => open, configurable: true });
  panel.dispatchEvent(new Event('toggle', { bubbles: true }));
}

describe('navigation menu', () => {
  it('binds a late panel and later triggers without duplicating listeners', () => {
    document.body.innerHTML = '<nav data-tlx-navigation-menu><a href="#late" data-tlx-nav-trigger popovertarget="late">First</a></nav>';
    const bar = document.querySelector<HTMLElement>('[data-tlx-navigation-menu]')!;
    const first = bar.querySelector<HTMLElement>('a')!;
    initNavigationMenus();
    const panel = document.createElement('div');
    panel.id = 'late';
    panel.setAttribute('popover', 'auto');
    let shown = 0;
    panel.showPopover = () => { shown += 1; };
    document.body.append(panel);
    initNavigationMenus();
    first.click();
    expect(shown).toBe(1);

    const second = document.createElement('a');
    second.href = '#second-panel';
    second.setAttribute('data-tlx-nav-trigger', '');
    second.setAttribute('popovertarget', 'second-panel');
    const secondPanel = document.createElement('div');
    secondPanel.id = 'second-panel';
    secondPanel.setAttribute('popover', 'auto');
    let secondShown = 0;
    secondPanel.showPopover = () => { secondShown += 1; };
    bar.append(second, secondPanel);
    initNavigationMenus();
    initNavigationMenus();
    second.click();
    expect(secondShown).toBe(1);
  });

  it('does not reopen after a second click dismisses a pending hover open', () => {
    vi.useFakeTimers();
    const { trigger, panel } = fixture();
    panel.showPopover = () => setPanelOpen(panel, true);
    panel.hidePopover = () => setPanelOpen(panel, false);
    initNavigationMenus();
    trigger.dispatchEvent(new Event('pointerenter'));
    trigger.click();
    trigger.click();
    vi.advanceTimersByTime(150);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    vi.useRealTimers();
  });

  it('does not reopen when a pointer press light-dismisses the panel before click', () => {
    const { trigger, panel } = fixture();
    panel.showPopover = () => setPanelOpen(panel, true);
    panel.hidePopover = () => setPanelOpen(panel, false);
    initNavigationMenus();
    trigger.click();
    trigger.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    setPanelOpen(panel, false);
    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps a focused panel open when the pointer leaves', () => {
    vi.useFakeTimers();
    const { trigger, panel } = fixture();
    panel.showPopover = () => setPanelOpen(panel, true);
    panel.hidePopover = () => setPanelOpen(panel, false);
    initNavigationMenus();
    trigger.focus();
    trigger.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(150);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    vi.useRealTimers();
  });

  it('keeps a hovered panel open when keyboard focus leaves', () => {
    vi.useFakeTimers();
    const { trigger, panel } = fixture();
    panel.showPopover = () => setPanelOpen(panel, true);
    panel.hidePopover = () => setPanelOpen(panel, false);
    initNavigationMenus();
    trigger.dispatchEvent(new Event('pointerenter'));
    trigger.focus();
    trigger.blur();
    vi.advanceTimersByTime(150);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    vi.useRealTimers();
  });

  it('does not close the panel on the first pointer click after focus', () => {
    const { trigger, panel } = fixture();
    panel.showPopover = () => setPanelOpen(panel, true);
    panel.hidePopover = () => setPanelOpen(panel, false);
    initNavigationMenus();
    trigger.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    trigger.focus();
    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('a click on a link trigger opens the panel and keeps the scroll position', () => {
    const { trigger, panel } = fixture();
    let shown = 0;
    panel.showPopover = () => {
      shown += 1;
      setPanelOpen(panel, true);
    };

    initNavigationMenus();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    trigger.dispatchEvent(event);

    expect(shown).toBe(1);
    expect(event.defaultPrevented).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('a second click closes the panel', () => {
    const { trigger, panel } = fixture();
    initNavigationMenus();

    panel.showPopover = () => setPanelOpen(panel, true);
    panel.hidePopover = () => setPanelOpen(panel, false);

    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('modified clicks keep browser semantics (no toggle, no preventDefault)', () => {
    const { trigger, panel } = fixture();
    let shown = 0;
    panel.showPopover = () => {
      shown += 1;
    };

    initNavigationMenus();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    trigger.dispatchEvent(event);

    expect(shown).toBe(0);
    expect(event.defaultPrevented).toBe(false);
  });

  it('an absolute-href link still toggles the panel without preventing navigation', () => {
    const { trigger, panel } = fixture('/products');
    let shown = 0;
    panel.showPopover = () => {
      shown += 1;
      setPanelOpen(panel, true);
    };

    initNavigationMenus();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    trigger.dispatchEvent(event);

    expect(shown).toBe(1);
    expect(event.defaultPrevented).toBe(false);
  });
});
