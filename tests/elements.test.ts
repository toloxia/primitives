import { beforeEach, describe, expect, it } from 'vitest';

import { initTlxElements } from '@primitives/elements/bind';
import { TLX_REGISTRY } from '@primitives/elements/registry';
import { initToggles } from '@primitives/components/toggle';
import { initTabs } from '@primitives/components/tabs';

function tick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('tlx-* elements', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('binds every registry tag and is idempotent', () => {
    document.body.innerHTML = Object.keys(TLX_REGISTRY)
      .map((tag) => `<${tag}></${tag}>`)
      .join('');
    initTlxElements();
    for (const tag of Object.keys(TLX_REGISTRY)) {
      expect(document.querySelector(tag)).not.toBeNull();
    }
    expect(() => initTlxElements()).not.toThrow();
  });

  it('writes roles at bind time and never overwrites authored ones', () => {
    document.body.innerHTML = '<tlx-tree></tlx-tree><tlx-menu role="dialog"></tlx-menu>';
    initTlxElements();
    const tree = document.querySelector('tlx-tree')!;
    const menu = document.querySelector('tlx-menu')!;
    expect(tree.getAttribute('role')).toBe('tree');
    expect(menu.getAttribute('role')).toBe('dialog');
  });

  it('makes decorative skeletons presentational without overriding authored roles', () => {
    document.body.innerHTML = '<tlx-skeleton></tlx-skeleton><tlx-skeleton role="status"></tlx-skeleton>';
    initTlxElements();
    const skeletons = document.querySelectorAll('tlx-skeleton');
    expect(skeletons[0]!.getAttribute('role')).toBe('presentation');
    expect(skeletons[1]!.getAttribute('role')).toBe('status');
  });

  it('keeps an authored button and preserves its type', () => {
    document.body.innerHTML = '<tlx-button><button type="submit">Send</button></tlx-button>';
    initTlxElements();
    const host = document.querySelector('tlx-button')!;
    expect(host.querySelectorAll('button')).toHaveLength(1);
    expect(host.querySelector('button')!.getAttribute('type')).toBe('submit');
    expect(host.querySelector('button')!.textContent).toBe('Send');
  });

  it('creates a button that wraps authored content', () => {
    document.body.innerHTML = '<tlx-button>Save <svg width="10" height="10"></svg></tlx-button>';
    initTlxElements();
    const host = document.querySelector('tlx-button')!;
    const button = host.querySelector(':scope > button')!;
    expect(button.getAttribute('type')).toBe('button');
    expect(button.textContent).toContain('Save');
    expect(button.querySelector('svg')).not.toBeNull();
    expect(host.textContent).toContain('Save');
  });

  it('creates a details control, wraps authored content, and mirrors open state', async () => {
    document.body.innerHTML =
      '<tlx-details open name="faq"><summary>Question</summary><p>Answer</p></tlx-details>';
    initTlxElements();
    const host = document.querySelector('tlx-details') as HTMLElement & { dataset: DOMStringMap };
    const details = host.querySelector<HTMLDetailsElement>(':scope > details')!;

    expect(details.open).toBe(true);
    // jsdom does not reflect the details `name` property; the content
    // attribute is what the wrapper contract guarantees.
    expect(details.getAttribute('name')).toBe('faq');
    expect(details.querySelector('summary')!.textContent).toBe('Question');
    expect(host.dataset.state).toBe('open');
    expect(host.hasAttribute('open')).toBe(true);

    details.open = false;
    details.dispatchEvent(new Event('toggle'));
    await tick();
    expect(host.dataset.state).toBe('closed');
    expect(host.hasAttribute('open')).toBe(false);

    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    await tick();
    expect(host.dataset.state).toBe('open');
    expect(host.hasAttribute('open')).toBe(true);
  });

  it('creates a checkbox control, forwards attributes, mirrors data-state', () => {
    document.body.innerHTML =
      '<tlx-checkbox checked name="notes" value="release">Release notes</tlx-checkbox>';
    initTlxElements();
    const host = document.querySelector('tlx-checkbox') as HTMLElement & { dataset: DOMStringMap };
    const input = host.querySelector<HTMLInputElement>(':scope > input')!;

    expect(input.type).toBe('checkbox');
    expect(input.checked).toBe(true);
    expect(input.name).toBe('notes');
    expect(input.value).toBe('release');
    // Label text stays on the host; inputs are void.
    expect(host.textContent).toContain('Release notes');
    expect(host.dataset.state).toBe('checked');

    input.click();
    expect(host.dataset.state).toBe('unchecked');
  });

  it('names a created checkbox from its host text, but keeps an authored name', () => {
    document.body.innerHTML =
      '<tlx-checkbox>Email me release notes</tlx-checkbox>' +
      '<tlx-checkbox aria-label="Custom name">Other</tlx-checkbox>';
    initTlxElements();
    const [auto, authored] = Array.from(document.querySelectorAll('tlx-checkbox')).map(
      (host) => host.querySelector<HTMLInputElement>('input')!,
    );
    expect(auto.getAttribute('aria-label')).toBe('Email me release notes');
    expect(authored.getAttribute('aria-label')).toBe('Custom name');
  });

  it('guarantees the switch contract on created and authored controls', () => {
    document.body.innerHTML =
      '<tlx-switch>Email</tlx-switch><tlx-switch><input type="checkbox"></tlx-switch>';
    initTlxElements();
    const [created, authored] = Array.from(document.querySelectorAll('tlx-switch'));
    for (const host of [created, authored]) {
      const input = host!.querySelector<HTMLInputElement>('input')!;
      expect(input.getAttribute('role')).toBe('switch');
      expect(input.hasAttribute('data-tlx-switch')).toBe(true);
    }

    created!.querySelector('input')!.click();
    expect((created as HTMLElement & { dataset: DOMStringMap }).dataset.state).toBe('checked');
  });

  it('re-mirrors a radio that a sibling in the same name group un-checked', () => {
    document.body.innerHTML =
      '<tlx-radio name="delivery" checked>Standard</tlx-radio>' +
      '<tlx-radio name="delivery">Express</tlx-radio>';
    initTlxElements();
    const hosts = Array.from(document.querySelectorAll('tlx-radio')) as Array<
      HTMLElement & { dataset: DOMStringMap }
    >;
    const [first, second] = hosts.map((host) => host.querySelector<HTMLInputElement>('input')!);
    expect(hosts[0].dataset.state).toBe('checked');

    // Checking the sibling un-checks the first radio with no event on it;
    // the change on the sibling is the only signal.
    second.checked = true;
    second.dispatchEvent(new Event('change', { bubbles: true }));
    expect(second.checked).toBe(true);
    expect(first.checked).toBe(false);
    expect(hosts[0].dataset.state).toBe('unchecked');
    expect(hosts[1].dataset.state).toBe('checked');
  });

  it('forwards slider attributes and mirrors data-value and data-disabled', async () => {
    document.body.innerHTML = '<tlx-slider min="0" max="10" step="2" value="4"></tlx-slider>';
    initTlxElements();
    const host = document.querySelector('tlx-slider') as HTMLElement & { dataset: DOMStringMap };
    const input = host.querySelector<HTMLInputElement>(':scope > input')!;

    expect(input.min).toBe('0');
    expect(input.max).toBe('10');
    expect(input.step).toBe('2');
    expect(host.dataset.value).toBe('4');

    input.value = '8';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(host.dataset.value).toBe('8');

    input.disabled = true;
    await tick(); // MutationObserver is async
    expect(host.dataset.disabled).toBe('true');

    input.disabled = false;
    await tick();
    expect(host.dataset.disabled).toBeUndefined();
  });

  it('activates click-activated controls when the host itself is clicked', () => {
    document.body.innerHTML =
      '<tlx-checkbox>Notify me</tlx-checkbox><tlx-button>Send</tlx-button>';
    initTlxElements();
    const checkboxHost = document.querySelector('tlx-checkbox') as HTMLElement & {
      dataset: DOMStringMap;
    };
    const checkbox = checkboxHost.querySelector<HTMLInputElement>('input')!;
    expect(checkbox.checked).toBe(false);

    checkboxHost.click();
    expect(checkbox.checked).toBe(true);
    expect(checkboxHost.dataset.state).toBe('checked');

    let buttonClicks = 0;
    document.querySelector('tlx-button')!.querySelector('button')!
      .addEventListener('click', () => { buttonClicks += 1; });
    document.querySelector('tlx-button')!.click();
    expect(buttonClicks).toBe(1);
  });

  it('focuses text-entry controls on host click without re-dispatching clicks', () => {
    document.body.innerHTML = '<tlx-input></tlx-input>';
    initTlxElements();
    const host = document.querySelector('tlx-input')!;
    const input = host.querySelector<HTMLInputElement>('input')!;
    let inputClicks = 0;
    input.addEventListener('click', () => { inputClicks += 1; });

    host.click();
    expect(document.activeElement).toBe(input);
    expect(inputClicks).toBe(0);
  });

  it('forwards dynamic attribute changes and removals to the control', async () => {
    document.body.innerHTML = '<tlx-input></tlx-input>';
    initTlxElements();
    const host = document.querySelector('tlx-input')!;
    const input = host.querySelector<HTMLInputElement>('input')!;

    host.setAttribute('placeholder', 'Your name');
    await tick();
    expect(input.getAttribute('placeholder')).toBe('Your name');

    host.removeAttribute('placeholder');
    await tick();
    expect(input.hasAttribute('placeholder')).toBe(false);

    host.setAttribute('required', '');
    await tick();
    expect(input.required).toBe(true);
  });

  it('forwards file-input attributes to the created control', () => {
    document.body.innerHTML =
      '<tlx-input type="file" multiple accept="image/*" capture="environment"></tlx-input>';
    initTlxElements();
    const input = document.querySelector('tlx-input')!.querySelector<HTMLInputElement>('input')!;

    expect(input.type).toBe('file');
    expect(input.multiple).toBe(true);
    expect(input.accept).toBe('image/*');
    // jsdom does not reflect the `capture` property; the content attribute
    // is what the wrapper contract guarantees.
    expect(input.getAttribute('capture')).toBe('environment');
  });

  it('binds elements rendered after the initial scan through the observer', async () => {
    initTlxElements();
    const host = document.createElement('tlx-checkbox');
    host.setAttribute('checked', '');
    document.body.appendChild(host);
    await tick(); // the document observer binds asynchronously

    const input = host.querySelector<HTMLInputElement>('input')!;
    expect(input.type).toBe('checkbox');
    expect((host as HTMLElement & { dataset: DOMStringMap }).dataset.state).toBe('checked');
  });

  it('does not duplicate controls across reconnects', () => {
    document.body.innerHTML = '<tlx-button>Go</tlx-button>';
    initTlxElements();
    const host = document.querySelector('tlx-button')!;
    expect(host.querySelectorAll('button')).toHaveLength(1);

    const parent = host.parentElement!;
    parent.removeChild(host);
    parent.appendChild(host);
    expect(host.querySelectorAll('button')).toHaveLength(1);
    expect(host.querySelector('button')!.textContent).toBe('Go');
  });
});

describe('hoisting: the interactive contract lands on the control', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('moves role, tabindex, and behavior hints off the host', () => {
    document.body.innerHTML = `
      <tlx-button id="t1" class="tab" role="tab" tabindex="-1" aria-selected="true"
        aria-label="First" data-value="one" data-panel="p1" data-tlx-toggle
        data-variant="accent">First</tlx-button>
    `;
    initTlxElements();

    const host = document.getElementById('t1')!;
    const control = host.querySelector('button')!;

    for (const name of ['role', 'tabindex', 'data-value', 'data-panel', 'data-tlx-toggle']) {
      expect(host.hasAttribute(name)).toBe(false);
    }
    expect(control.getAttribute('role')).toBe('tab');
    expect(control.getAttribute('tabindex')).toBe('-1');
    expect(control.getAttribute('data-value')).toBe('one');
    expect(control.getAttribute('data-panel')).toBe('p1');
    expect(control.hasAttribute('data-tlx-toggle')).toBe(true);

    // The host stays the authoring and styling surface.
    expect(host.getAttribute('class')).toBe('tab');
    expect(host.getAttribute('data-variant')).toBe('accent');
  });

  it('mirrors aria-* onto both so the host stays styleable by state', () => {
    document.body.innerHTML = '<tlx-button role="tab" aria-selected="true">One</tlx-button>';
    initTlxElements();

    const host = document.querySelector('tlx-button')!;
    const control = host.querySelector('button')!;
    // The control is the tab assistive tech sees; the host keeps a copy
    // purely so `[aria-selected]` and `aria-selected:` still match it.
    expect(control.getAttribute('role')).toBe('tab');
    expect(control.getAttribute('aria-selected')).toBe('true');
    expect(host.getAttribute('aria-selected')).toBe('true');
    expect(host.hasAttribute('role')).toBe(false);
  });

  it('mirrors state the behavior sets even when the host never authored it', async () => {
    document.body.innerHTML = `
      <tlx-tabs>
        <tlx-button role="tab" data-panel="p1" aria-selected="true">One</tlx-button>
        <tlx-button role="tab" data-panel="p2">Two</tlx-button>
      </tlx-tabs>
      <tlx-tab-panel id="p1">one</tlx-tab-panel>
      <tlx-tab-panel id="p2" hidden>two</tlx-tab-panel>
    `;
    initTlxElements();
    initTabs();

    const hosts = Array.from(document.querySelectorAll('tlx-button'));
    const controls = hosts.map((host) => host.querySelector('button')!);
    expect(hosts[1]!.hasAttribute('aria-selected')).toBe(false);

    controls[1]!.click();
    await tick();

    // Both hosts track their control, authored or not.
    expect(hosts[0]!.getAttribute('aria-selected')).toBe('false');
    expect(hosts[1]!.getAttribute('aria-selected')).toBe('true');
    expect(controls[0]!.getAttribute('aria-selected')).toBe('false');
    expect(controls[1]!.getAttribute('aria-selected')).toBe('true');
  });

  it('carries a behavior-driven aria change on the control back to the host', async () => {
    document.body.innerHTML = '<tlx-button data-tlx-toggle aria-pressed="false">Bold</tlx-button>';
    initTlxElements();
    initToggles();

    const host = document.querySelector('tlx-button')!;
    const control = host.querySelector('button')!;

    control.click();
    await tick();

    expect(control.getAttribute('aria-pressed')).toBe('true');
    expect(host.getAttribute('aria-pressed')).toBe('true');
  });

  it('hoists attributes the host gains after bind', async () => {
    document.body.innerHTML = '<tlx-button>More</tlx-button>';
    initTlxElements();
    const host = document.querySelector('tlx-button')!;
    const control = host.querySelector('button')!;

    host.setAttribute('aria-expanded', 'false');
    host.setAttribute('data-tlx-menu-trigger', '');
    await tick();

    expect(control.getAttribute('aria-expanded')).toBe('false');
    expect(control.hasAttribute('data-tlx-menu-trigger')).toBe(true);
    expect(host.hasAttribute('data-tlx-menu-trigger')).toBe(false);
  });

  it('keeps hoisting when an authored control is swapped in', async () => {
    document.body.innerHTML = '<tlx-button role="tab">First</tlx-button>';
    initTlxElements();
    const host = document.querySelector('tlx-button')!;
    expect(host.querySelector('button')!.getAttribute('role')).toBe('tab');

    host.innerHTML = '<button type="submit">Send</button>';
    await tick();

    const control = host.querySelector('button')!;
    expect(control.getAttribute('type')).toBe('submit');
    expect(control.getAttribute('role')).toBe('tab');
    expect(host.hasAttribute('role')).toBe(false);
  });

  it('hoists combobox ARIA onto the real input inside tlx-input', () => {
    document.body.innerHTML = `
      <tlx-input role="combobox" aria-expanded="false" aria-controls="opts"
        aria-autocomplete="list"></tlx-input>
    `;
    initTlxElements();
    const host = document.querySelector('tlx-input')!;
    const input = host.querySelector('input')!;

    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.getAttribute('aria-controls')).toBe('opts');
    expect(host.hasAttribute('role')).toBe(false);
  });

  it('never hoists on a wrapper that mirrors state onto the host', () => {
    document.body.innerHTML = '<tlx-checkbox data-value="release">Notes</tlx-checkbox>';
    initTlxElements();
    const host = document.querySelector('tlx-checkbox')!;

    expect(host.getAttribute('data-value')).toBe('release');
    expect(host.querySelector('input')!.hasAttribute('data-value')).toBe(false);
    expect(host.getAttribute('data-state')).toBe('unchecked');
  });
});

  it('activates a checkbox when its external host label is clicked', () => {
    document.body.innerHTML = '<label for="updates">Updates</label><tlx-checkbox id="updates"></tlx-checkbox>';
    initTlxElements();
    document.querySelector<HTMLLabelElement>('label')!.click();
    expect(document.querySelector<HTMLInputElement>('tlx-checkbox input')!.checked).toBe(true);
  });

  it('focuses the replacement control when an external host label is clicked', async () => {
    document.body.innerHTML = '<label for="name">Name</label><tlx-input id="name"></tlx-input>';
    initTlxElements();
    const host = document.querySelector<HTMLElement>('tlx-input')!;
    const replacement = document.createElement('input');
    host.replaceChildren(replacement);
    await new Promise((resolve) => setTimeout(resolve, 0));
    document.querySelector<HTMLLabelElement>('label')!.click();
    expect(document.activeElement).toBe(replacement);
  });
