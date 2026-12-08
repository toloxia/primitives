import { describe, expect, it } from 'vitest';

import { initOtp } from '@primitives/components/inputOtp';

function fixture(count = 3): { root: HTMLElement; inputs: HTMLInputElement[] } {
  const cells = Array.from({ length: count }, () => '<input inputmode="numeric" maxlength="1" />').join('');
  document.body.innerHTML = `<div data-tlx-otp aria-label="Code">${cells}</div>`;
  const root = document.querySelector<HTMLElement>('[data-tlx-otp]')!;
  return { root, inputs: Array.from(root.querySelectorAll<HTMLInputElement>('input')) };
}

describe('input otp', () => {
  it('advances focus as digits are typed', () => {
    const { inputs } = fixture();
    initOtp();

    inputs[0]!.value = '4';
    inputs[0]!.dispatchEvent(new Event('input', { bubbles: true }));

    expect(document.activeElement).toBe(inputs[1]);
  });

  it('distributes a pasted or autofilled code across the fields', () => {
    const { root, inputs } = fixture();
    initOtp();

    inputs[0]!.value = '123456';
    inputs[0]!.dispatchEvent(new Event('input', { bubbles: true }));

    expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3']);
    expect(root.dataset.value).toBe('123');
  });

  it('retreats and clears on Backspace from an empty field', () => {
    const { inputs } = fixture();
    initOtp();

    inputs[1]!.focus();
    inputs[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));

    expect(document.activeElement).toBe(inputs[0]);
    expect(inputs[0]!.value).toBe('');
  });

  it('fires tlx:change when the code completes', () => {
    const { root, inputs } = fixture();
    initOtp();

    let value = '';
    root.addEventListener('tlx:change', (event) => (value = (event as CustomEvent).detail.value));
    for (const [index, input] of inputs.entries()) {
      input.value = String(index + 1);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    expect(value).toBe('123');
  });
});

  it('mirrors prefilled values without emitting a completion event on binding', () => {
    const { root, inputs } = fixture();
    inputs[0]!.value = '1';
    inputs[1]!.value = '2';
    inputs[2]!.value = '3';
    let changes = 0;
    root.addEventListener('tlx:change', () => changes++);
    initOtp();
    expect(root.dataset.value).toBe('123');
    expect(changes).toBe(0);
  });

  it('updates its value when its form is reset', async () => {
    document.body.innerHTML = '<form><div data-tlx-otp><input value="1"><input value="2"></div></form>';
    const root = document.querySelector<HTMLElement>('[data-tlx-otp]')!;
    const inputs = root.querySelectorAll<HTMLInputElement>('input');
    initOtp();
    inputs[0]!.value = '3';
    inputs[0]!.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('form')!.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(root.dataset.value).toBe('12');
  });

  it('binds fields added after an initially empty root', () => {
    document.body.innerHTML = '<div data-tlx-otp></div>';
    const root = document.querySelector<HTMLElement>('[data-tlx-otp]')!;
    initOtp();
    root.innerHTML = '<input><input>';
    initOtp();
    const inputs = root.querySelectorAll<HTMLInputElement>('input');
    inputs[0]!.value = '1';
    inputs[0]!.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.activeElement).toBe(inputs[1]);
  });
