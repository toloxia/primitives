import { describe, expect, it } from 'vitest';

import { initTrees } from '@primitives/components/tree';

function fixture(): HTMLElement {
  document.body.innerHTML = `
    <ul role="tree" data-tlx-tree aria-label="Project">
      <li role="treeitem" data-value="src" aria-expanded="false">
        <span>src</span>
        <ul role="group" hidden>
          <li role="treeitem" data-value="main">main.ts</li>
          <li role="treeitem" data-value="app">app.tsx</li>
        </ul>
      </li>
      <li role="treeitem" data-value="readme">README.md</li>
    </ul>
  `;
  return document.querySelector<HTMLElement>('[role="tree"]')!;
}

describe('tree', () => {
  it('expands and collapses on arrow-right / arrow-left', () => {
    const tree = fixture();
    initTrees();

    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    src.focus();
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(src.getAttribute('aria-expanded')).toBe('true');
    expect(tree.querySelector<HTMLElement>('[role="group"]')!.hasAttribute('hidden')).toBe(false);

    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(src.getAttribute('aria-expanded')).toBe('false');
    expect(tree.querySelector<HTMLElement>('[role="group"]')!.hasAttribute('hidden')).toBe(true);
  });

  it('descends into children and rises to the parent', () => {
    const tree = fixture();
    initTrees();

    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    src.focus();
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); // expand
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); // descend
    expect(document.activeElement?.dataset.value).toBe('main');

    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); // up (leaf)
    expect(document.activeElement?.dataset.value).toBe('src');
  });

  it('selects exclusively on click and mirrors data-value', () => {
    const tree = fixture();
    initTrees();

    tree.querySelector<HTMLElement>('[data-value="readme"]')!.click();

    expect(tree.dataset.value).toBe('readme');
    expect(tree.querySelector<HTMLElement>('[data-value="readme"]')!.getAttribute('aria-selected')).toBe('true');
  });

  it('skips collapsed children when roving', () => {
    const tree = fixture();
    initTrees();

    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    src.focus();
    tree.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));

    expect(document.activeElement?.dataset.value).toBe('readme');
  });

  it('stamps aria-level from nesting depth', () => {
    const tree = fixture();
    initTrees();

    expect(tree.querySelector<HTMLElement>('[data-value="src"]')!.getAttribute('aria-level')).toBe('1');
    expect(tree.querySelector<HTMLElement>('[data-value="main"]')!.getAttribute('aria-level')).toBe('2');
    expect(tree.querySelector<HTMLElement>('[data-value="readme"]')!.getAttribute('aria-level')).toBe('1');
  });
});
