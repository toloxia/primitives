import { describe, expect, it } from 'vitest';
import { initAccordions } from '@primitives/components/accordion';

describe('accordion keyboard navigation', () => {
  it('moves and wraps between disclosure triggers without toggling them', () => {
    document.body.innerHTML = `<div data-tlx-accordion>
      <details open><summary>First</summary><p>First panel</p></details>
      <details><summary>Second</summary><p>Second panel</p></details>
      <details><summary>Third</summary><p>Third panel</p></details>
    </div>`;
    initAccordions();
    const [first, second, third] = Array.from(document.querySelectorAll<HTMLElement>('summary'));
    first!.focus();
    expect([first!, second!, third!].every(item => !item.hasAttribute('tabindex'))).toBe(true);
    first!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(document.activeElement).toBe(third);
    expect([first!, second!, third!].every(item => !item.hasAttribute('tabindex'))).toBe(true);
    third!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(document.activeElement).toBe(first);
    expect(document.querySelector('details')!.open).toBe(true);
  });

  it('does not move into a nested accordion', () => {
    document.body.innerHTML = `<div data-tlx-accordion>
      <details><summary>Outer first</summary><div data-tlx-accordion><details><summary>Inner</summary></details></div></details>
      <details><summary>Outer second</summary></details>
    </div>`;
    initAccordions();
    const [first, inner, second] = Array.from(document.querySelectorAll<HTMLElement>('summary'));
    first!.focus();
    first!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(second);
    expect(inner!.hasAttribute('tabindex')).toBe(false);
  });
});
