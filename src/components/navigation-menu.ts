/**
 * Navigation menu: a horizontal list of links where some entries carry a
 * disclosure panel, opened on hover or focus in the desktop-site tradition.
 *
 * Markup contract:
 *
 * ```html
 * <nav aria-label="Main">
 *   <ul role="menubar" data-tlx-navigation-menu>
 *     <li>
 *       <a href="/products" data-tlx-nav-trigger popovertarget="products-panel"
 *          aria-expanded="false" aria-haspopup="true">Products</a>
 *       <div id="products-panel" popover class="nav-panel">…links…</div>
 *     </li>
 *   </ul>
 * </nav>
 * ```
 *
 * Hovering or focusing a trigger shows its panel (after a short
 * intent delay on hover, so crossing the bar does not strobe panels);
 * leaving both trigger and panel hides it. The Popover API keeps light
 * dismiss, `Esc`, and top-layer stacking; links inside the panel stay
 * plain anchors, so the widget never traps focus the way a menu must.
 */

import { bindPanel, panelOpen, togglePanel } from './shared.ts';

const HOVER_INTENT_MS = 120;

function initNavigationMenus(root: ParentNode = document): void {
  for (const bar of root.querySelectorAll<HTMLElement>('tlx-navigation-menu, [data-tlx-navigation-menu]')) {
    if (bar.dataset.tlxNavigationBound === 'true') continue;
    bar.dataset.tlxNavigationBound = 'true';

    for (const trigger of bar.querySelectorAll<HTMLElement>('[data-tlx-nav-trigger]')) {
      const panelId = trigger.getAttribute('popovertarget') ?? '';
      const panel = trigger.ownerDocument.getElementById(panelId);
      if (panel === null) continue;

      bindPanel(trigger, panel);

      let hoverTimer: ReturnType<typeof setTimeout> | undefined;
      let hideTimer: ReturnType<typeof setTimeout> | undefined;

      const open = () => {
        if (hideTimer !== undefined) clearTimeout(hideTimer);
        if (hoverTimer === undefined) {
          hoverTimer = setTimeout(() => {
            hoverTimer = undefined;
            togglePanel(panel, true);
          }, HOVER_INTENT_MS);
        }
      };
      const openNow = () => {
        // Keyboard focus is deliberate: no intent delay on this path.
        if (hoverTimer !== undefined) {
          clearTimeout(hoverTimer);
          hoverTimer = undefined;
        }
        if (hideTimer !== undefined) clearTimeout(hideTimer);
        togglePanel(panel, true);
      };
      const closeSoon = () => {
        if (hoverTimer !== undefined) {
          clearTimeout(hoverTimer);
          hoverTimer = undefined;
        }
        if (hideTimer !== undefined) clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          hideTimer = undefined;
          togglePanel(panel, false);
        }, HOVER_INTENT_MS);
      };

      trigger.addEventListener('pointerenter', open);
      trigger.addEventListener('focus', openNow);
      trigger.addEventListener('pointerleave', closeSoon);
      trigger.addEventListener('blur', (event) => {
        // relatedTarget is the element receiving focus; activeElement is
        // still body while the blur event is being dispatched.
        const next = event.relatedTarget;
        if (next instanceof Node && (panel.contains(next) || trigger.contains(next))) return;
        closeSoon();
      });
      panel.addEventListener('pointerenter', () => {
        if (hideTimer !== undefined) clearTimeout(hideTimer);
      });
      panel.addEventListener('pointerleave', closeSoon);
      panel.addEventListener('focusin', () => {
        if (hideTimer !== undefined) clearTimeout(hideTimer);
      });
      panel.addEventListener('focusout', (event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && (panel.contains(next) || trigger.contains(next))) return;
        closeSoon();
      });

      // popovertarget is button-only in HTML, so a link trigger gets no
      // native click toggle: the natural tap or click on the trigger must
      // open the panel itself. Buttons (and button-type inputs) already
      // toggle natively and are left alone.
      const togglesNatively =
        trigger instanceof HTMLButtonElement ||
        (trigger instanceof HTMLInputElement && trigger.type === 'button');
      if (!togglesNatively) {
        trigger.addEventListener('click', (event) => {
          // Modified clicks (new tab, download) keep browser semantics.
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) {
            return;
          }
          const href = trigger.getAttribute('href');
          // A fragment link has no destination of its own; it is a pure
          // disclosure toggle and must not jump the scroll position.
          if (href !== null && href.startsWith('#')) event.preventDefault();
          togglePanel(panel, !panelOpen(panel));
        });
      }
    }
  }
}

export { initNavigationMenus };
