import { describe, expect, it } from 'vitest';

import { initToggles } from '@primitives/components/toggle';
import { initToggleGroups } from '@primitives/components/toggle-group';

describe('toggle', () => {
  it('flips aria-pressed and reports the change', () => {
    document.body.innerHTML =
      '<button type="button" data-tlx-toggle aria-pressed="false">Bold</button>';
    initToggles();

    const button = document.querySelector<HTMLElement>('[data-tlx-toggle]')!;
    let pressed: boolean | undefined;
    button.addEventListener('tlx:change', (event) => (pressed = (event as CustomEvent).detail.pressed));

    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(pressed).toBe(true);

    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  it('defaults an omitted aria-pressed to false', () => {
    document.body.innerHTML = '<button type="button" data-tlx-toggle>Mute</button>';
    initToggles();

    expect(document.querySelector<HTMLElement>('[data-tlx-toggle]')!.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('toggle group', () => {
  it('keeps exactly one pressed in single mode', () => {
    document.body.innerHTML = `
      <div role="group" data-tlx-toggle-group aria-label="View">
        <button type="button" data-tlx-toggle data-value="list" aria-pressed="true">List</button>
        <button type="button" data-tlx-toggle data-value="grid">Grid</button>
      </div>
    `;
    initToggleGroups();

    const group = document.querySelector<HTMLElement>('[data-tlx-toggle-group]')!;
    group.querySelectorAll<HTMLElement>('[data-tlx-toggle]')[1]!.click();

    expect(group.dataset.value).toBe('grid');
    expect(group.querySelectorAll('[aria-pressed="true"]').length).toBe(1);
  });

  it('lets every toggle press independently in multiple mode', () => {
    document.body.innerHTML = `
      <div role="group" data-tlx-toggle-group data-tlx-type="multiple" aria-label="Filters">
        <button type="button" data-tlx-toggle data-value="a" aria-pressed="true">A</button>
        <button type="button" data-tlx-toggle data-value="b">B</button>
      </div>
    `;
    initToggleGroups();

    const group = document.querySelector<HTMLElement>('[data-tlx-toggle-group]')!;
    group.querySelectorAll<HTMLElement>('[data-tlx-toggle]')[1]!.click();

    expect(group.dataset.value.split(' ').sort()).toEqual(['a', 'b']);
  });

  it('emits tlx:change with the pressed values', () => {
    document.body.innerHTML = `
      <div role="group" data-tlx-toggle-group aria-label="View">
        <button type="button" data-tlx-toggle data-value="list" aria-pressed="true">List</button>
        <button type="button" data-tlx-toggle data-value="grid">Grid</button>
      </div>
    `;
    initToggleGroups();

    const group = document.querySelector<HTMLElement>('[data-tlx-toggle-group]')!;
    let values: string[] = [];
    group.addEventListener('tlx:change', (event) => (values = (event as CustomEvent).detail.values));

    group.querySelectorAll<HTMLElement>('[data-tlx-toggle]')[1]!.click();
    expect(values).toEqual(['grid']);
  });
});
