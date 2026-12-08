import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Toggle: a button whose pressed state is script-managed. HTML has no
 * native "stays pressed" button, so this one attribute toggle is the
 * smallest honest component in the layer.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-toggle aria-pressed="false">Bold</tlx-toggle>
 * ```
 *
 * Click flips `aria-pressed` and dispatches `tlx:change`. Style
 * `[aria-pressed='true']`.
 */

function initToggles(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const button of queryIncludingRoot<HTMLElement>(root, '[data-tlx-toggle]')) {
    if (button.dataset.tlxToggleBound === 'true') continue;
    // A toggle-group owns its members' semantics (single vs multiple,
    // allow-none); binding here too would double-flip each click.
    if (button.closest('tlx-toggle-group, [data-tlx-toggle-group]') !== null) continue;
    button.dataset.tlxToggleBound = 'true';
    if (button.getAttribute('aria-pressed') === null) {
      button.setAttribute('aria-pressed', 'false');
    }
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true' || button.matches(':disabled')) return;
      const pressed = button.getAttribute('aria-pressed') === 'true';
      button.setAttribute('aria-pressed', pressed ? 'false' : 'true');
      button.dispatchEvent(
        new CustomEvent('tlx:change', {
          bubbles: true,
          detail: { pressed: !pressed },
        }),
      );
    });
  }
}

export { initToggles };
