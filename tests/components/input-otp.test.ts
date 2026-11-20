import { describe, expect, it } from 'vitest';

import { initOtp } from '@primitives/components/input-otp';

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
