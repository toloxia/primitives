import type { TlxSpec } from '../interfaces/elements/registry.ts';
import type { TlxStateOf } from '../types/elements/registry.ts';

const checkedState: TlxStateOf = control => ({
  state: (control as HTMLInputElement).checked ? 'checked' : 'unchecked',
});

const checkedAndDisabled: TlxStateOf = control => ({
  state: (control as HTMLInputElement).checked ? 'checked' : 'unchecked',
  ...(control.hasAttribute('disabled') ? { disabled: 'true' } : {}),
});

const sliderState: TlxStateOf = control => {
  const input = control as HTMLInputElement;
  return {
    value: input.value,
    ...(input.hasAttribute('disabled') ? { disabled: 'true' } : {}),
  };
};

function buttonWrapper(...markers: string[]): TlxSpec {
  return {
    control: 'button',
    wrap: true,
    hoist: true,
    forward: ['type', 'disabled', 'form', 'name', 'value', 'popovertarget'],
    prepare: control => {
      if (control.getAttribute('type') === null) control.setAttribute('type', 'button');
      for (const marker of markers) control.setAttribute(marker, '');
    },
  };
}

function inputWrapper(type: string, forward: string[]): TlxSpec {
  return {
    control: 'input',
    hoist: true,
    forward,
    prepare: control => {
      if (control.getAttribute('type') === null) control.setAttribute('type', type);
    },
  };
}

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
    prepare: control => {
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
    prepare: control => control.setAttribute('type', 'checkbox'),
    state: checkedState,
    nameFromContent: true,
  },

  'tlx-radio': {
    control: 'input',
    pick: 'input[type="radio"]',
    forward: ['checked', 'disabled', 'name', 'value', 'aria-label', 'aria-labelledby'],
    prepare: control => control.setAttribute('type', 'radio'),
    state: checkedAndDisabled,
    nameFromContent: true,
  },
  'tlx-radio-group-item': {
    control: 'input',
    pick: 'input[type="radio"]',
    forward: ['checked', 'disabled', 'name', 'value', 'aria-label', 'aria-labelledby'],
    prepare: control => control.setAttribute('type', 'radio'),
    state: checkedAndDisabled,
    nameFromContent: true,
  },

  'tlx-switch': {
    control: 'input',
    pick: 'input[type="checkbox"]',
    forward: ['checked', 'disabled', 'name', 'value', 'aria-label', 'aria-labelledby'],
    prepare: control => {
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
    forward: [
      'min',
      'max',
      'step',
      'value',
      'disabled',
      'aria-label',
      'aria-labelledby',
      'aria-valuetext',
    ],
    prepare: control => control.setAttribute('type', 'range'),
    state: sliderState,
  },

  // ── Composite primitives ─────────────────────────────────────────────────
  // Interactions no single native element represents. The binding sets the
  // role (when ARIA names one); the behavior modules bind the tag names.

  'tlx-tabs': { role: 'tablist' },
  // A tab is a button wrapper so the semantic tab keeps native keyboard
  // activation while the author styles the family-specific host element.
  'tlx-tab': {
    role: 'tab',
    tabindex: '-1',
    control: 'button',
    wrap: true,
    hoist: true,
    forward: ['type', 'disabled', 'form', 'name', 'value', 'popovertarget'],
    prepare: control => {
      if (control.getAttribute('type') === null) control.setAttribute('type', 'button');
    },
  },
  'tlx-tab-panel': { role: 'tabpanel' },

  'tlx-menu': { role: 'menu' },
  'tlx-menu-trigger': buttonWrapper('data-tlx-menu-trigger'),
  'tlx-menu-item': { role: 'menuitem', tabindex: '-1' },
  'tlx-menu-checkbox-item': { role: 'menuitemcheckbox', tabindex: '-1' },
  'tlx-menu-radio-item': { role: 'menuitemradio', tabindex: '-1' },
  'tlx-menu-sub-trigger': {
    role: 'menuitem',
    tabindex: '-1',
    ...buttonWrapper('data-tlx-submenu'),
  },
  'tlx-menu-group': { role: 'group' },
  'tlx-menu-separator': { role: 'separator' },
  'tlx-menubar': { role: 'menubar' },
  'tlx-menubar-trigger': buttonWrapper('data-tlx-menu-trigger'),
  'tlx-context-menu': {},
  'tlx-navigation-menu': {},
  'tlx-navigation-menu-trigger': {
    control: 'a',
    wrap: true,
    hoist: true,
    forward: ['href', 'target', 'rel', 'download', 'hreflang', 'referrerpolicy', 'popovertarget'],
    prepare: control => control.setAttribute('data-tlx-nav-trigger', ''),
  },

  'tlx-listbox': { role: 'listbox' },
  'tlx-option': { role: 'option', tabindex: '-1' },
  'tlx-listbox-option': { role: 'option', tabindex: '-1' },
  'tlx-select-option': { role: 'option', tabindex: '-1' },
  'tlx-combobox-option': { role: 'option', tabindex: '-1' },
  'tlx-combobox-input': {
    role: 'combobox',
    ...inputWrapper('text', [
      'type', 'name', 'value', 'placeholder', 'required', 'disabled', 'readonly',
      'autocomplete', 'inputmode', 'aria-label', 'aria-labelledby',
    ]),
  },
  'tlx-combobox-list': { role: 'listbox' },

  'tlx-tree': { role: 'tree' },
  'tlx-tree-item': { role: 'treeitem', tabindex: '-1' },
  'tlx-tree-group': { role: 'group' },

  'tlx-toggle-group': { role: 'group' },
  'tlx-toggle': buttonWrapper('data-tlx-toggle'),
  'tlx-toggle-group-item': buttonWrapper('data-tlx-toggle'),
  'tlx-radio-group': { role: 'radiogroup' },
  'tlx-toolbar': { role: 'toolbar' },
  'tlx-toolbar-item': buttonWrapper(),

  'tlx-toasts': { role: 'region' },
  'tlx-resize-handle': { role: 'separator' },
  'tlx-resizable-handle': { role: 'separator', tabindex: '0' },
  'tlx-pagination': { role: 'navigation' },
  'tlx-breadcrumb': { role: 'navigation' },
  'tlx-drawer': {},
  'tlx-drawer-trigger': buttonWrapper('data-tlx-drawer-open'),
  'tlx-drawer-close': buttonWrapper('data-tlx-drawer-close'),
  'tlx-container': {},
  'tlx-badge': {},
  'tlx-card': {},
  'tlx-skeleton': { role: 'presentation' },
  'tlx-app-bar': {},
  'tlx-avatar': {},
  'tlx-divider': { role: 'separator' },
  'tlx-stack': {},
  'tlx-tooltip': { role: 'tooltip' },

  'tlx-carousel': { role: 'region' },
  'tlx-carousel-slide': {},
  'tlx-carousel-prev': buttonWrapper('data-tlx-carousel-prev'),
  'tlx-carousel-next': buttonWrapper('data-tlx-carousel-next'),
  'tlx-carousel-pause': buttonWrapper('data-tlx-carousel-pause'),
  'tlx-carousel-indicators': { role: 'tablist' },
  'tlx-accordion': {},
  'tlx-accordion-item': {
    control: 'details',
    wrap: true,
    forward: ['open', 'name'],
    state: control => ({
      state: (control as HTMLDetailsElement).open ? 'open' : 'closed',
    }),
    reflect: ['open'],
  },
  'tlx-details': {
    control: 'details',
    wrap: true,
    forward: ['open', 'name'],
    state: control => ({
      state: (control as HTMLDetailsElement).open ? 'open' : 'closed',
    }),
    reflect: ['open'],
  },
  'tlx-combobox': {},
  'tlx-date-picker-input': inputWrapper('text', [
    'type', 'name', 'value', 'placeholder', 'required', 'disabled', 'readonly',
    'autocomplete', 'inputmode', 'aria-label', 'aria-labelledby',
  ]),
  'tlx-date-picker-trigger': buttonWrapper('data-tlx-date-picker-trigger'),
  'tlx-resizable': {},
  'tlx-calendar': {},
  'tlx-calendar-prev': buttonWrapper('data-tlx-prev'),
  'tlx-calendar-next': buttonWrapper('data-tlx-next'),
  'tlx-calendar-month-label': {
    control: 'span',
    wrap: true,
    prepare: control => control.setAttribute('data-tlx-month-label', ''),
  },
  'tlx-calendar-grid': {
    role: 'grid',
    control: 'table',
    wrap: true,
    hoist: true,
    prepare: control => control.setAttribute('data-tlx-grid', ''),
  },
  'tlx-date-picker': {},
  'tlx-otp': {},
  'tlx-file-field': {},
  'tlx-file-field-input': inputWrapper('file', [
    'type', 'name', 'disabled', 'required', 'multiple', 'accept', 'capture',
  ]),
  'tlx-file-field-dropzone': buttonWrapper('data-tlx-dropzone'),
  'tlx-otp-input': inputWrapper('text', [
    'type', 'name', 'value', 'disabled', 'required', 'maxlength', 'inputmode', 'autocomplete',
  ]),
  'tlx-select': {},
};

export type { TlxSpec } from '../interfaces/elements/registry.ts';
export type { TlxStateOf } from '../types/elements/registry.ts';
