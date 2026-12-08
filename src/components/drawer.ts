import { queryIncludingRoot } from '../internal/query.ts';

/**
 * Drawer: a side panel over a scrim, for transient tasks and filters. The
 * module owns a modal `<dialog>` (top layer, focus trap, Esc, backdrop)
 * built from the host's content; the host's `open` attribute is the
 * author-facing state.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-drawer-trigger data-tlx-drawer-open="filters">Filters</tlx-drawer-trigger>
 * <tlx-drawer id="filters" side="right" aria-label="Filters">
 *   <p>Panel content.</p>
 *   <tlx-drawer-close>Close</tlx-drawer-close>
 * </tlx-drawer>
 * ```
 *
 * `side` is `right` (default), `left`, `top`, or `bottom`; the stylesheet
 * slides the panel in from that edge (`data-state="open|closed"` mirrors
 * the dialog for CSS). `[data-tlx-drawer-close]` anywhere inside closes;
 * `[data-tlx-drawer-open="<id>"]` on any button opens that drawer; a click
 * on the backdrop (the dialog element itself) closes, matching the
 * popover/light-dismiss feel users expect from a drawer.
 */

function initDrawers(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  const doc = root === document ? document : root.ownerDocument ?? document;

  for (const host of queryIncludingRoot<HTMLElement>(root, 'tlx-drawer, [data-tlx-drawer]')) {
    if (host.dataset.tlxDrawerBound === 'true') continue;
    host.dataset.tlxDrawerBound = 'true';

    if (!host.hasAttribute('side')) host.setAttribute('side', 'right');

    // The dialog is module-owned: wrappers guarantee controls, composites
    // own their subtree. Authored content moves inside.
    let dialog = host.querySelector<HTMLDialogElement>('dialog');
    if (dialog === null) {
      dialog = doc.createElement('dialog');
      for (const attr of ['aria-label', 'aria-labelledby']) {
        const value = host.getAttribute(attr);
        if (value !== null) {
          dialog.setAttribute(attr, value);
          host.removeAttribute(attr);
        }
      }
      while (host.firstChild !== null) dialog.append(host.firstChild);
      host.append(dialog);
    }

    const sync = () => {
      const open = dialog!.open;
      host.setAttribute('data-state', open ? 'open' : 'closed');
      if (open && !host.hasAttribute('open')) host.setAttribute('open', '');
      else if (!open && host.hasAttribute('open')) host.removeAttribute('open');
    };

    // showModal is the point (top layer, focus trap); engines without it
    // (older jsdom, ancient browsers) fall back through show() to the
    // open attribute, and state stays truthful everywhere.
    const openModal = () => {
      const dlg = dialog!;
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else if (typeof dlg.show === 'function') dlg.show();
      else dlg.setAttribute('open', '');
      sync();
    };

    const closeModal = () => {
      const dlg = dialog!;
      if (typeof dlg.close === 'function') dlg.close();
      else dlg.removeAttribute('open');
      sync();
    };

    // Author state: the open attribute drives showModal/close.
    new MutationObserver(() => {
      const want = host.hasAttribute('open');
      if (want && !dialog!.open) openModal();
      else if (!want && dialog!.open) closeModal();
    }).observe(host, { attributes: true, attributeFilter: ['open'] });

    // Real browsers close via Esc and emit 'close'; sync mirrors it back.
    dialog.addEventListener('close', sync);

    host.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-tlx-drawer-close]') !== null) {
        closeModal();
        return;
      }
      // The dialog itself also receives clicks on empty panel space. Only
      // clicks outside its bounds belong to the backdrop.
      if (target === dialog && event instanceof MouseEvent) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) closeModal();
      }
    });

    if (host.id !== '') {
      for (const opener of doc.querySelectorAll<HTMLElement>('[data-tlx-drawer-open]')) {
        if (opener.getAttribute('data-tlx-drawer-open') === host.id) {
          opener.addEventListener('click', openModal);
        }
      }
    }

    // A drawer authored open starts open; every drawer starts with a state.
    if (host.hasAttribute('open') && !dialog.open) openModal();
    sync();
  }
}

export { initDrawers };
