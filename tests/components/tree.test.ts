import { describe, expect, it, vi } from 'vitest';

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
  it('skips disabled children when descending into an expanded branch', () => {
    const tree = fixture();
    tree.querySelector('[data-value="main"]')!.setAttribute('aria-disabled', 'true');
    initTrees();
    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    src.focus();
    src.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    src.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement?.getAttribute('data-value')).toBe('app');
  });

  it('retains selected collapsed descendants in the multi-select value', () => {
    const tree = fixture();
    tree.setAttribute('data-tlx-multi', '');
    tree.querySelector('[data-value="main"]')!.setAttribute('aria-selected', 'true');
    initTrees();
    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    src.focus();
    src.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true, cancelable: true }));
    expect(tree.dataset.value!.split(' ')).toEqual(['src', 'main', 'readme']);
  });

  it('does not hijack editing keys inside a tree item', () => {
    const tree = fixture();
    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    const input = document.createElement('input');
    src.append(input);
    initTrees();
    input.focus();
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(src.getAttribute('aria-expanded')).toBe('false');
  });

  it('leaves clicks on nested controls to those controls', () => {
    const tree = fixture();
    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    const input = document.createElement('input');
    input.type = 'checkbox';
    src.append(input);
    initTrees();
    const changes = vi.fn();
    tree.addEventListener('tlx:change', changes);
    input.click();
    expect(input.checked).toBe(true);
    expect(src.getAttribute('aria-expanded')).toBe('false');
    expect(src.getAttribute('aria-selected')).not.toBe('true');
    expect(changes).not.toHaveBeenCalled();
  });

  it('still activates a tree item that is itself a button', () => {
    document.body.innerHTML = '<div role="tree" data-tlx-tree><button role="treeitem" data-value="file">File</button></div>';
    const tree = document.querySelector<HTMLElement>('[role="tree"]')!;
    initTrees();
    tree.querySelector<HTMLButtonElement>('[role="treeitem"]')!.click();
    expect(tree.dataset.value).toBe('file');
  });

  it('navigates when the tree items themselves are buttons', () => {
    document.body.innerHTML = '<div role="tree" data-tlx-tree><button role="treeitem" data-value="one">One</button><button role="treeitem" data-value="two">Two</button></div>';
    const tree = document.querySelector<HTMLElement>('[role="tree"]')!;
    initTrees();
    const buttons = tree.querySelectorAll<HTMLButtonElement>('[role="treeitem"]');
    buttons[0]!.focus();
    buttons[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(buttons[1]);
    buttons[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(tree.dataset.value).toBe('two');
  });

  it('does not repeatedly toggle a branch or selection when activation is held', () => {
    const tree = fixture();
    tree.setAttribute('data-tlx-multi', '');
    initTrees();
    const src = tree.querySelector<HTMLElement>('[data-value="src"]')!;
    src.focus();
    src.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    src.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true }));
    expect(src.getAttribute('aria-expanded')).toBe('true');
    src.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    src.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true, cancelable: true }));
    expect(src.getAttribute('aria-selected')).toBe('true');
  });
});
