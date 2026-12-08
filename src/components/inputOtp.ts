import { queryIncludingRoot } from '../internal/query.ts';

/**
 * One-time-code input: N single-character fields that behave as one.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-otp aria-label="Verification code">
 *   <tlx-otp-input inputmode="numeric" maxlength="1" autocomplete="one-time-code"></tlx-otp-input>
 *   <tlx-otp-input inputmode="numeric" maxlength="1"></tlx-otp-input>
 *   <tlx-otp-input inputmode="numeric" maxlength="1"></tlx-otp-input>
 * </tlx-otp>
 * ```
 *
 * Typing advances, Backspace on an empty field retreats and clears, arrows
 * walk fields, and a paste fills from the first field with every digit of
 * the clipboard text (not just one). The container's `data-value` mirrors
 * the code and `tlx:change` fires when the last field gains a character.
 */

function fields(root: HTMLElement): HTMLInputElement[] {
  return Array.from(root.querySelectorAll<HTMLInputElement>('input'));
}

function syncValue(root: HTMLElement, inputs: HTMLInputElement[], announce = true): void {
  const value = inputs.map((input) => input.value).join('');
  root.dataset.value = value;
  if (announce && !inputs.some((input) => input.value === '')) {
    root.dispatchEvent(new CustomEvent('tlx:change', { bubbles: true, detail: { value } }));
  }
}

/** Spill digit characters forward from `start`, then focus the last filled. */
function distribute(
  inputs: HTMLInputElement[],
  start: number,
  digits: string[],
): void {
  for (let offset = 0; offset < digits.length; offset += 1) {
    const target = inputs[start + offset];
    const digit = digits[offset];
    if (target === undefined || digit === undefined) break;
    target.value = digit;
  }
  const last = Math.max(Math.min(start + digits.length, inputs.length) - 1, 0);
  inputs[last]?.focus();
}

function initOtp(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const container of queryIncludingRoot<HTMLElement>(root, 'tlx-otp, [data-tlx-otp]')) {
    if (container.dataset.tlxOtpBound === 'true') continue;
    const inputs = fields(container);
    if (inputs.length === 0) continue;
    container.dataset.tlxOtpBound = 'true';
    syncValue(container, inputs, false);
    (inputs[0]?.form ?? container.closest('form'))?.addEventListener('reset', (event) => {
      setTimeout(() => {
        if (!event.defaultPrevented) syncValue(container, inputs, false);
      }, 0);
    });

    inputs.forEach((input, index) => {
      input.addEventListener('input', () => {
        // Digits only: inputmode is a soft hint, desktop keyboards still
        // send letters, and a stray character must not advance the code.
        const digits = input.value.replace(/\D/g, '');
        if (digits.length > 1) {
          // Autofill can put the whole code in one field; spill it forward.
          distribute(inputs, index, Array.from(digits));
        } else if (digits.length === 1) {
          input.value = digits;
          inputs[index + 1]?.focus();
        } else {
          input.value = '';
        }
        syncValue(container, inputs);
      });

      input.addEventListener('keydown', (event) => {
        if (event.key === 'Backspace' && input.value === '') {
          const previous = inputs[index - 1];
          if (previous !== undefined) {
            event.preventDefault();
            previous.value = '';
            previous.focus();
            syncValue(container, inputs);
          }
        } else if (event.key === 'ArrowLeft' && index > 0) {
          event.preventDefault();
          inputs[index - 1]?.focus();
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          inputs[index + 1]?.focus();
        }
      });

      input.addEventListener('paste', (event) => {
        const text = event.clipboardData?.getData('text') ?? '';
        const digits = Array.from(text.replace(/\D/g, ''));
        if (digits.length === 0) return;
        event.preventDefault();
        distribute(inputs, index, digits);
        syncValue(container, inputs);
      });
    });
  }
}

export { initOtp };
