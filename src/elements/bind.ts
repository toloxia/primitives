/**
 * Binding for the `tlx-*` element surface.
 *
 * Tags are kebab-case (`<tlx-switch>`, `<tlx-tree-item>`), so the local
 * name the parser produces is exactly the name the author wrote. The
 * surface stays a binding scan rather than registered custom elements on
 * purpose: the contract is a set of attributes, roles and light-DOM
 * children that must remain inspectable and editable by any other library,
 * and `customElements.define()` would take over the upgrade path, reject
 * redefinition across bundles, and pull in lifecycle semantics this
 * package does not need. That is why this file exists: behavior is bound
 * by scanning the document for registry tags, not by `customElements`.
 *
 * Everything stays in the light DOM: no shadow roots, no
 * `ElementInternals`. Roles and ARIA are ordinary attributes; wrapper
 * state mirrors onto the host as `data-*` attributes so both CSS and
 * Tailwind can style the same inspectable DOM.
 *
 * Wrapper mechanics, in order:
 *
 * 1. Binding writes `role` and the composite default `tabindex` when the
 *    author left them absent, then guarantees the native control (found
 *    via `pick`, created when missing).
 * 2. A created control receives the element's child content when the spec
 *    says `wrap` (button-like); void controls keep content beside them.
 * 3. A `hoist` wrapper moves the host's interactive contract onto the
 *    control: `role`, `tabindex`, and the `data-value` / `data-panel` /
 *    `data-activation` / `data-tlx-*` hints the behavior modules query.
 *    That is what lets `<tlx-button role="tab">` stand in for a native
 *    tab: the behaviors find, rove and announce the real `<button>`.
 *    `aria-*` moves too but keeps a host copy, mirrored both ways, so
 *    `[aria-selected]` and `data-[state=open]`-style selectors still
 *    match the element the author wrote. `id`, `class`, `style` and other
 *    `data-*` hooks never move: the host stays the styling surface.
 * 4. Forwarded attributes sync host → control at bind time and on every
 *    host attribute change (a microtask later, via MutationObserver); an
 *    attribute the host drops is removed from the control. Authored
 *    control attributes the host never had are left alone.
 * 5. State mirrors control → host (`data-state`, `data-value`,
 *    `data-disabled`, per spec) at bind time, on `input`/`change`, and
 *    whenever the control's own `disabled`/`checked`/`value` changes.
 * 6. A click on the host itself (not the control) is the whole host being
 *    the hit target, like a `<label>`: for click-activated wrappers
 *    (button, checkbox, radio, switch) it clicks the control; for
 *    text-entry and slider wrappers it focuses the control.
 * 7. Host childList changes re-run the find-or-create, so an authored
 *    control swapped in later still gets the full contract.
 *
 * One document-level observer watches for elements added after the scan
 * (SPA renders, hydration); already-bound elements are skipped, so
 * calling `initTlxElements()` again after injecting markup only binds
 * the new nodes.
 */

import { canUseDOM } from '../internal/env.ts';
import { TLX_REGISTRY, type TlxSpec } from './registry.ts';

const CONTROL_OBSERVED: string[] = ['disabled', 'checked', 'value', 'open'];

/** Registry specs keyed by lowercase local name, so an author who writes `<TLX-BUTTON>` binds too. */
const SPEC_BY_LOCAL_NAME: ReadonlyMap<string, TlxSpec> = new Map(
  Object.entries(TLX_REGISTRY).map(([tag, spec]) => [tag.toLowerCase(), spec]),
);

const boundElements = new WeakSet<Element>();
const boundControls = new WeakSet<HTMLElement>();
const observedDocuments = new WeakSet<Document>();

/** Keys a wrapper currently has mirrored on its host's dataset. */
const mirroredKeys = new WeakMap<HTMLElement, string[]>();

interface WrapperRuntime {
  control: HTMLElement | null;
  observer: MutationObserver | null;
}

const wrapperRuntimes = new WeakMap<HTMLElement, WrapperRuntime>();

function findControl(host: HTMLElement, spec: TlxSpec): HTMLElement | null {
  return host.querySelector<HTMLElement>(`:scope > ${spec.pick ?? spec.control}`);
}

function createControl(host: HTMLElement, spec: TlxSpec): HTMLElement {
  const control = document.createElement(spec.control!) as HTMLElement;
  if (spec.wrap === true) {
    for (const child of Array.from(host.childNodes)) control.appendChild(child);
  }
  host.insertBefore(control, host.firstChild);
  return control;
}

function syncForward(host: HTMLElement, spec: TlxSpec, control: HTMLElement): void {
  if (spec.forward === undefined) return;
  for (const name of spec.forward) {
    if (host.hasAttribute(name)) control.setAttribute(name, host.getAttribute(name)!);
  }
}

/**
 * Framework property forwarding. React (and Vue) write boolean and number
 * props as JS properties on the element, never as attributes, so the
 * attribute observer above cannot see `disabled={x}` or `min={0}`. Define
 * an instance accessor for each forwarded control property: reads
 * delegate to the control, writes update the control and keep the host
 * attribute in step so the observer and `[disabled]` styling stay
 * coherent. Defined once per host; the attribute path keeps working for
 * plain-HTML authors.
 */
const CONTROL_PROPERTIES: Record<string, 'boolean' | 'number' | 'string'> = {
  disabled: 'boolean',
  checked: 'boolean',
  readonly: 'boolean',
  required: 'boolean',
  multiple: 'boolean',
  open: 'boolean',
  value: 'string',
  min: 'number',
  max: 'number',
  step: 'number',
};

function definePropertyForward(host: HTMLElement, spec: TlxSpec, control: HTMLElement): void {
  if (spec.forward === undefined) return;
  for (const name of spec.forward) {
    const kind = CONTROL_PROPERTIES[name];
    if (kind === undefined || !(name in control)) continue;
    // A framework that rendered before this bind leaves its value as an
    // own expando property (React's boolean/number prop path). Replace it
    // with the accessor and forward the captured initial value.
    const own = Object.getOwnPropertyDescriptor(host, name);
    const initial = own !== undefined ? own.value : undefined;
    if (own !== undefined) delete (host as unknown as Record<string, unknown>)[name];
    Object.defineProperty(host, name, {
      configurable: true,
      get: () => (control as unknown as Record<string, unknown>)[name],
      set: (next: unknown) => {
        (control as unknown as Record<string, unknown>)[name] = next;
        if (kind === 'boolean') {
          if (next === true) host.setAttribute(name, '');
          else host.removeAttribute(name);
        } else {
          host.setAttribute(name, String(next));
        }
      },
    });
    if (initial !== undefined) {
      (host as unknown as Record<string, unknown>)[name] = initial;
    }
  }
}

/** Non-prefixed attributes that only mean something on the real control. */
const HOISTED_NAMES: string[] = ['role', 'tabindex', 'data-value', 'data-panel', 'data-activation'];

function isHoistable(name: string): boolean {
  return HOISTED_NAMES.includes(name) || name.startsWith('aria-') || name.startsWith('data-tlx-');
}

/** What each wrapper took off its host, so a swapped-in control inherits it. */
const hoistedAttributes = new WeakMap<HTMLElement, Map<string, string>>();

/** Controls whose aria-label this binding derived from the host's text. */
const autoNamedControls = new WeakSet<HTMLElement>();

function applyContentName(host: HTMLElement, control: HTMLElement): void {
  const authored =
    control.hasAttribute('aria-labelledby') ||
    control.hasAttribute('title') ||
    (control instanceof HTMLInputElement && (control.labels?.length ?? 0) > 0);
  if (authored) {
    autoNamedControls.delete(control);
    return;
  }
  if (!autoNamedControls.has(control) && control.hasAttribute('aria-label')) return;
  const text = (host.textContent ?? '').trim().replace(/\s+/g, ' ');
  if (text === '') {
    if (autoNamedControls.delete(control)) control.removeAttribute('aria-label');
    return;
  }
  control.setAttribute('aria-label', text);
  autoNamedControls.add(control);
}

/**
 * Move one interactive attribute from host to control. A host that no
 * longer has the attribute is left alone: after the first pass every
 * remaining removal record is this function's own work, and undoing it
 * would strip the contract back off the control.
 *
 * `aria-*` keeps its host copy. The host is a generic element, so
 * assistive tech reads the state from the control and ignores the
 * duplicate; what the duplicate buys is styling and inspection, so
 * `[aria-selected='true']` and Tailwind's `aria-selected:` keep matching
 * the element the author actually wrote.
 */
function hoistOne(host: HTMLElement, control: HTMLElement, name: string): boolean {
  if (!host.hasAttribute(name)) return false;
  let record = hoistedAttributes.get(host);
  if (record === undefined) {
    record = new Map();
    hoistedAttributes.set(host, record);
  }
  const value = host.getAttribute(name)!;
  record.set(name, value);
  control.setAttribute(name, value);
  if (!name.startsWith('aria-')) host.removeAttribute(name);
  return true;
}

function hoistContract(host: HTMLElement, control: HTMLElement): boolean {
  let moved = false;
  for (const attribute of Array.from(host.attributes)) {
    if (isHoistable(attribute.name) && hoistOne(host, control, attribute.name)) moved = true;
  }
  // Re-apply what an earlier pass lifted off the host onto the control it
  // just replaced: a framework re-render swapping the button out must not
  // quietly drop the authored role or ARIA state.
  for (const [name, value] of hoistedAttributes.get(host) ?? []) {
    if (control.getAttribute(name) !== value) {
      control.setAttribute(name, value);
      moved = true;
    }
  }
  return moved;
}

/**
 * ARIA state the behavior modules write onto the element carrying the
 * role. Mirrored control → host whether or not the author wrote it, so
 * `[aria-selected]` on the host means the same thing as on the control.
 */
const MIRRORED_ARIA: string[] = [
  'aria-selected',
  'aria-checked',
  'aria-expanded',
  'aria-pressed',
  'aria-disabled',
  'aria-current',
  'aria-invalid',
  'aria-valuenow',
];

/**
 * Keep the host's `aria-*` mirror honest: behaviors write state to the
 * control (the element carrying the role), so watch those names there and
 * copy them back. The host observer's records are drained afterwards so
 * the mirror landing does not read as a fresh authoring change and hoist
 * itself straight back off.
 */
function bindAriaMirror(host: HTMLElement, control: HTMLElement, runtime: WrapperRuntime): void {
  const sync = (): void => {
    for (const name of MIRRORED_ARIA) {
      const value = control.getAttribute(name);
      if (value === null) host.removeAttribute(name);
      else if (host.getAttribute(name) !== value) host.setAttribute(name, value);
    }
    runtime.observer?.takeRecords();
  };
  sync();
  new MutationObserver(sync).observe(control, {
    attributes: true,
    attributeFilter: MIRRORED_ARIA,
  });
}

function mirror(host: HTMLElement, spec: TlxSpec, control: HTMLElement): void {
  if (spec.state === undefined) return;
  for (const key of mirroredKeys.get(host) ?? []) delete host.dataset[key];
  const keys: string[] = [];
  for (const [key, value] of Object.entries(spec.state(control))) {
    host.dataset[key] = value;
    keys.push(key);
  }
  mirroredKeys.set(host, keys);
  for (const name of spec.reflect ?? []) {
    // Native <details> updates its open property before the toggle event,
    // but reflects the attribute a beat later; read the property so the
    // host never lags the panel it mirrors. The write is guarded: setAttribute
    // fires a record even when the value is unchanged, and this attribute is
    // in both observers' paths, so an unguarded write would loop forever.
    const value =
      name === 'open' && control instanceof HTMLDetailsElement
        ? control.open
          ? ''
          : null
        : control.getAttribute(name);
    if (value === null) {
      if (host.hasAttribute(name)) host.removeAttribute(name);
    } else if (host.getAttribute(name) !== value) {
      host.setAttribute(name, value);
    }
  }
}

function bindControl(host: HTMLElement, spec: TlxSpec, control: HTMLElement): void {
  if (boundControls.has(control)) return;
  boundControls.add(control);
  if (spec.state !== undefined) {
    const mirrorNow = (): void => mirror(host, spec, control);
    control.addEventListener('input', mirrorNow);
    control.addEventListener('change', mirrorNow);
    control.addEventListener('toggle', mirrorNow);
    // Scripts toggle properties directly (`control.disabled = true`); no
    // event fires, so watch the attributes the state mirrors read.
    new MutationObserver(mirrorNow).observe(control, {
      attributes: true,
      attributeFilter: CONTROL_OBSERVED,
    });
    // Radios: checking a sibling un-checks this control without any event
    // on it, so its mirror would go stale. The change event on the member
    // that got checked is the only signal; re-read this control's state
    // when any same-name radio changes. Scoped to the form when the
    // control has one, so a big page does not fan every change out to
    // every radio wrapper.
    if (control instanceof HTMLInputElement && control.type === 'radio') {
      const scope = control.form ?? control.ownerDocument;
      scope.addEventListener('change', (event) => {
        const target = event.target;
        if (
          target instanceof HTMLInputElement &&
          target.type === 'radio' &&
          target.name === control.name
        ) {
          mirrorNow();
        }
      });
    }
  }
}

/** Labels whose click already forwards focus to a wrapper's control. */
const labelClicks = new WeakSet<HTMLLabelElement>();
let labelSequence = 0;

/**
 * A custom-element host is not labelable, so `<label for="host-id">` names
 * and focuses nothing. Keep the id on the styling host, then give the real
 * control the label's accessible name and forward the click to it.
 */
function bindHostLabels(host: HTMLElement, control: HTMLElement): void {
  if (host.id === '' || !host.isConnected) return;
  const labels = Array.from(
    host.ownerDocument.querySelectorAll<HTMLLabelElement>(`label[for="${CSS.escape(host.id)}"]`),
  );
  if (labels.length === 0) return;
  if (control instanceof HTMLInputElement && (control.labels?.length ?? 0) > 0) return;

  const named = new Set((control.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean));
  for (const label of labels) {
    if (label.id === '') label.id = `tlx-label-${++labelSequence}`;
    named.add(label.id);
  }
  if (!control.hasAttribute('aria-label')) {
    control.setAttribute('aria-labelledby', Array.from(named).join(' '));
  }
  for (const label of labels) {
    if (labelClicks.has(label)) continue;
    labelClicks.add(label);
    label.addEventListener('click', (event) => {
      if (event.defaultPrevented || (event.target instanceof Element &&
        event.target.closest('a[href], button, input, select, textarea') !== null)) return;
      const current = wrapperRuntimes.get(host)?.control;
      if (current === null || current === undefined || current.matches(':disabled')) return;
      current.focus();
      if (current instanceof HTMLInputElement && (current.type === 'checkbox' || current.type === 'radio')) {
        current.click();
      }
    });
  }
}

function ensureControl(host: HTMLElement, spec: TlxSpec, runtime: WrapperRuntime): void {
  const control = findControl(host, spec) ?? createControl(host, spec);
  runtime.control = control;
  spec.prepare?.(control);
  if (spec.nameFromContent === true) applyContentName(host, control);
  if (spec.hoist === true) {
    hoistContract(host, control);
    bindAriaMirror(host, control, runtime);
  }
  syncForward(host, spec, control);
  definePropertyForward(host, spec, control);
  mirror(host, spec, control);
  bindControl(host, spec, control);
  bindHostLabels(host, control);
  // React may append the input before its label in the same commit.
  queueMicrotask(() => bindHostLabels(host, control));
}

function bindWrapper(host: HTMLElement, spec: TlxSpec): void {
  const runtime: WrapperRuntime = { control: null, observer: null };
  wrapperRuntimes.set(host, runtime);
  ensureControl(host, spec, runtime);

  const forwardAttribute = (name: string): void => {
    const control = runtime.control;
    if (control === null) return;
    const value = host.getAttribute(name);
    if (value === null) control.removeAttribute(name);
    else control.setAttribute(name, value);
  };

  const observer = new MutationObserver((mutations) => {
    let childrenChanged = false;
    let moved = false;
    for (const mutation of mutations) {
      if (mutation.type === 'childList') childrenChanged = true;
      else if (mutation.attributeName === null) continue;
      else if (spec.hoist === true && isHoistable(mutation.attributeName)) {
        const control = runtime.control;
        if (control === null) continue;
        const value = host.getAttribute(mutation.attributeName);
        // A host value that already matches the control is the aria mirror
        // landing, not a fresh authoring change; hoisting it would strip
        // the mirror and re-notify the control observer.
        const isMirrorWrite =
          value !== null && value === control.getAttribute(mutation.attributeName);
        if (!isMirrorWrite) moved = hoistOne(host, control, mutation.attributeName) || moved;
      } else forwardAttribute(mutation.attributeName);
    }
    // Drop the records the hoist removals just queued: the next delivery
    // would only see attributes the host no longer has.
    if (moved) observer.takeRecords();
    if (childrenChanged) ensureControl(host, spec, runtime);
  });
  observer.observe(host, {
    // A hoisting wrapper watches every attribute, since `aria-*` and
    // `data-tlx-*` are open-ended name sets a filter cannot express.
    ...(spec.hoist === true || spec.forward === undefined
      ? {}
      : { attributeFilter: spec.forward }),
    attributes: spec.forward !== undefined || spec.hoist === true,
    childList: true,
  });
  runtime.observer = observer;

  // A click on the host itself (the authored label text, the padding
  // around the control) activates the control for wrappers whose control
  // is click-activated (button, checkbox, radio, switch): the whole host
  // is the hit target, like a <label>. Text-entry controls only get
  // focus; re-dispatching a click on an input or range would place the
  // caret or jump the thumb.
  const activatesOnHostClick =
    spec.control === 'button' || (spec.state !== undefined && spec.control !== 'details');
  host.addEventListener('click', (event) => {
    if (event.target !== host || runtime.control === null) return;
    if (activatesOnHostClick) runtime.control.click();
    else runtime.control.focus();
  });
}

function bindElement(element: Element): void {
  const spec = SPEC_BY_LOCAL_NAME.get(element.localName);
  if (spec === undefined || boundElements.has(element)) return;
  boundElements.add(element);
  if (spec.role !== undefined && !element.hasAttribute('role')) {
    element.setAttribute('role', spec.role);
  }
  if (spec.tabindex !== undefined && !element.hasAttribute('tabindex')) {
    element.setAttribute('tabindex', spec.tabindex);
  }
  if (spec.control !== undefined) bindWrapper(element as HTMLElement, spec);
}

function scan(root: ParentNode): void {
  if (root instanceof Element) bindElement(root);
  for (const element of root.querySelectorAll('*')) bindElement(element);
}

function scanAdded(node: Node): void {
  if (!(node instanceof Element)) return;
  bindElement(node);
  for (const element of node.getElementsByTagName('*')) bindElement(element);
}

function observeDocument(doc: Document): void {
  if (observedDocuments.has(doc)) return;
  observedDocuments.add(doc);
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) scanAdded(node);
    }
  }).observe(doc, { childList: true, subtree: true });
}

/**
 * Bind every registry-tagged element under `root`: roles and composite
 * tab indexes where the author left them absent, and the full wrapper
 * contract for native-control wrappers. Also installs one observer per
 * document so elements rendered later bind on arrival.
 *
 * Idempotent per element and safe to call repeatedly: after injecting
 * markup, a second call (or the observer itself) binds only the new
 * nodes.
 */
function initTlxElements(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (!canUseDOM || root === undefined) return;
  scan(root);
  const doc = root instanceof Document ? root : root.ownerDocument;
  if (doc !== null) observeDocument(doc);
}

export { initTlxElements };
