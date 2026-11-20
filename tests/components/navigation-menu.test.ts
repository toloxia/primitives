import { afterEach, describe, expect, it } from 'vitest';

import { initNavigationMenus } from '@primitives/components/navigation-menu';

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
