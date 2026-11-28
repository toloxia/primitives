/**
 * The public `tlx-*` element registry: every tag the library binds, with
 * the contract its binding carries.
 *
 * Tags are kebab-case (`<tlx-tree>`, `<tlx-switch>`), the one element
 * naming convention HTML actually enforces: the parser lowercases every
 * tag name, so an authored `<tlx-tree>` has the local name `tlx-tree` in
 * the DOM and in every selector. A PascalCase authoring form would render
 * as `tlxtree` — invisible in DevTools, unmatchable by eye, and impossible
 * to style without guessing at the lowercased result.
 *
 * Two kinds of entries live here:
 *
 * - **Native-control wrappers** declare a `control` (and optionally a
 *   `pick` selector for authored controls). The wrapper guarantees a real
 *   native control exists inside the element, forwards documented
 *   attributes host → control, and mirrors control state back onto the
 *   host as `data-*` attributes. The native control stays the source of
 *   truth for behavior; the wrapper is an authoring and styling surface.
 * - **Composite primitives** declare the `role` the element represents
 *   (when ARIA has one for it). Roles are written as ordinary attributes
 *   so they stay inspectable; behavior modules bind the tag names.
 *
 * This table is the single source of truth for `initTlxElements()` and
 * for documentation. Tags not in this table do not exist.
 */

/** How a wrapper mirrors its control's state onto the host element. */
export type TlxStateOf = (control: Element) => Record<string, string>;

export interface TlxSpec {
  /** ARIA role written as a plain attribute at bind time (never overwritten). */
  role?: string;
  /**
   * Default `tabindex` for composite items the behaviors focus
   * programmatically (`-1`: rovable or click-focusable, never a Tab stop
   * the container did not choose). Applied only when the author left no
   * `tabindex`.
   */
  tabindex?: string;
  /** Tag of the real native control a wrapper guarantees. */
  control?: string;
  /** Selector beyond the bare tag for finding an authored control. */
  pick?: string;
  /** Attributes forwarded host → control, both at bind time and on change. */
  forward?: string[];
  /**
   * Move the host's interactive contract onto the control, so the real
   * native element is the thing behaviors bind, rove, and announce:
   * `role`, `tabindex`, and the `data-value` / `data-panel` /
   * `data-activation` / `data-tlx-*` hints the behavior modules query.
   * `aria-*` moves as well but keeps a mirrored copy on the host, which is
   * what state selectors and Tailwind `aria-*:` variants match.
   *
   * `id`, `class`, `style` and other `data-*` hooks always stay on the
   * host, which remains the authoring and styling surface.
   *
   * Only for wrappers with no mirrored `state`: state writes `data-value`
   * onto the host, which a hoist pass would move out from under it.
   */
  hoist?: boolean;
  /**
   * Move the host's authored child content inside the created control
   * (button-like wrappers). Void controls (inputs) leave content in place.
   */
  wrap?: boolean;
  /** Guarantees applied to authored and created controls alike. */
  prepare?: (control: HTMLElement) => void;
  /** State mirrored control → host as `data-*` attributes. */
  state?: TlxStateOf;
  /** Boolean/valued attributes reflected control → host when state changes. */
  reflect?: string[];
  /** Use the host's visible text as the control's fallback accessible name. */
  nameFromContent?: boolean;
}

const checkedState: TlxStateOf = (control) => ({
  state: (control as HTMLInputElement).checked ? 'checked' : 'unchecked',
});

const checkedAndDisabled: TlxStateOf = (control) => ({
  state: (control as HTMLInputElement).checked ? 'checked' : 'unchecked',
  ...(control.hasAttribute('disabled') ? { disabled: 'true' } : {}),
});

const sliderState: TlxStateOf = (control) => {
  const input = control as HTMLInputElement;
  return {
    value: input.value,
    ...(input.hasAttribute('disabled') ? { disabled: 'true' } : {}),
  };
};

export const TLX_REGISTRY: Record<string, TlxSpec> = {
  // ── Native-control wrappers ──────────────────────────────────────────────
  // Each exists so one authoring element can carry the markup surface, the
  // forwarded attributes, and the mirrored state, while a real native
  // control inside keeps keyboard, form, and screen-reader behavior.

  'tlx-button': {
    control: 'button',
    wrap: true,
    hoist: true,
    forward: ['type', 'disabled', 'form', 'name', 'value', 'popovertarget'],
    prepare: (control) => {
      // Default only: an authored `<button type="submit">` keeps its type.
      if (control.getAttribute('type') === null) control.setAttribute('type', 'button');
    },
  },

  'tlx-input': {
    control: 'input',
    hoist: true,
    forward: [
      'type',
      'name',
      'value',
      'placeholder',
      'required',
      'disabled',
      'readonly',
      'autocomplete',
      'pattern',
      'minlength',
      'maxlength',
      'multiple',
      'accept',
      'capture',
      'inputmode',
    ],
  },

  'tlx-checkbox': {
    control: 'input',
    pick: 'input[type="checkbox"]',
    forward: ['checked', 'disabled', 'name', 'value', 'aria-label', 'aria-labelledby'],
    prepare: (control) => control.setAttribute('type', 'checkbox'),
    state: checkedState,
    nameFromContent: true,
  },

  'tlx-radio': {
    control: 'input',
    pick: 'input[type="radio"]',
    forward: ['checked', 'disabled', 'name', 'value', 'aria-label', 'aria-labelledby'],
    prepare: (control) => control.setAttribute('type', 'radio'),
    state: checkedAndDisabled,
    nameFromContent: true,
  },

  'tlx-switch': {
    control: 'input',
    pick: 'input[type="checkbox"]',
    forward: ['checked', 'disabled', 'name', 'value', 'aria-label', 'aria-labelledby'],
    prepare: (control) => {
      control.setAttribute('type', 'checkbox');
      control.setAttribute('role', 'switch');
      // The drag-to-toggle module binds by this attribute; the wrapper
      // guarantees the contract whether the control was authored or created.
      control.setAttribute('data-tlx-switch', '');
    },
    state: checkedState,
    nameFromContent: true,
  },

  'tlx-slider': {
    control: 'input',
    pick: 'input[type="range"]',
    forward: ['min', 'max', 'step', 'value', 'disabled', 'aria-label', 'aria-labelledby', 'aria-valuetext'],
    prepare: (control) => control.setAttribute('type', 'range'),
    state: sliderState,
  },

  // ── Composite primitives ─────────────────────────────────────────────────
  // Interactions no single native element represents. The binding sets the
  // role (when ARIA names one); the behavior modules bind the tag names.

  'tlx-tabs': { role: 'tablist' },
  'tlx-tab-panel': { role: 'tabpanel' },

  'tlx-menu': { role: 'menu' },
  'tlx-menu-item': { role: 'menuitem', tabindex: '-1' },
  'tlx-menu-checkbox-item': { role: 'menuitemcheckbox', tabindex: '-1' },
  'tlx-menu-radio-item': { role: 'menuitemradio', tabindex: '-1' },
  'tlx-menubar': { role: 'menubar' },
  'tlx-navigation-menu': {},

  'tlx-listbox': { role: 'listbox' },
  'tlx-option': { role: 'option', tabindex: '-1' },

  'tlx-tree': { role: 'tree' },
  'tlx-tree-item': { role: 'treeitem', tabindex: '-1' },
  'tlx-tree-group': { role: 'group' },

  'tlx-toggle-group': { role: 'group' },
  'tlx-radio-group': { role: 'radiogroup' },
  'tlx-toolbar': { role: 'toolbar' },

  'tlx-toasts': { role: 'region' },
  'tlx-resize-handle': { role: 'separator' },
  'tlx-pagination': { role: 'navigation' },
  'tlx-breadcrumb': { role: 'navigation' },
  'tlx-drawer': {},
  'tlx-container': {},
  'tlx-badge': {},
  'tlx-card': {},
  'tlx-skeleton': { role: 'placeholder' },
  'tlx-app-bar': {},
  'tlx-avatar': {},
  'tlx-divider': { role: 'separator' },
  'tlx-stack': {},
  'tlx-tooltip': {},

  'tlx-carousel': { role: 'region' },
  'tlx-accordion': {},
  'tlx-details': {
    control: 'details',
    wrap: true,
    forward: ['open', 'name'],
    state: (control) => ({
      state: (control as HTMLDetailsElement).open ? 'open' : 'closed',
    }),
    reflect: ['open'],
  },
  'tlx-combobox': {},
  'tlx-resizable': {},
  'tlx-calendar': {},
  'tlx-date-picker': {},
  'tlx-otp': {},
  'tlx-file-field': {},
  'tlx-select': {},
};
