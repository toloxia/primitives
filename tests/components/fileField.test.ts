import { afterEach, describe, expect, it, vi } from 'vitest';

import { initFileFields } from '@primitives/components/fileField';

function fixture(): { input: HTMLInputElement; dropzone: HTMLElement; drop(files: File[]): void } {
  document.body.innerHTML = '<div data-tlx-file-field><input type="file"><button data-tlx-dropzone>Choose</button></div>';
  const input = document.querySelector<HTMLInputElement>('input')!;
  const dropzone = document.querySelector<HTMLElement>('button')!;
  let assigned: File[] = [];
  Object.defineProperty(input, 'files', { configurable: true, get: () => assigned, set: (files: File[]) => { assigned = files; } });
  const drop = (files: File[]) => {
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { files } });
    dropzone.dispatchEvent(event);
  };
  return { input, dropzone, drop };
}

describe('file field', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('ignores dropped files when the input is disabled', () => {
    const { input, drop } = fixture();
    input.disabled = true;
    let changes = 0;
    input.addEventListener('change', () => changes++);
    initFileFields();
    drop([new File(['a'], 'a.txt')]);
    expect(input.files).toHaveLength(0);
    expect(changes).toBe(0);
  });

  it('keeps only the first dropped file on a single-file input', () => {
    vi.stubGlobal('DataTransfer', class {
      files: File[] = [];
      items = { add: (file: File) => { this.files.push(file); } };
    });
    const { input, drop } = fixture();
    initFileFields();
    drop([new File(['a'], 'a.txt'), new File(['b'], 'b.txt')]);
    expect(input.files).toHaveLength(1);
    expect(input.files?.[0]?.name).toBe('a.txt');
  });
});

  it('binds when controls arrive after an initially empty container', () => {
    document.body.innerHTML = '<div data-tlx-file-field></div>';
    initFileFields();
    const container = document.querySelector<HTMLElement>('[data-tlx-file-field]')!;
    container.innerHTML = '<input type="file"><button type="button" data-tlx-dropzone>Choose</button>';
    const input = container.querySelector<HTMLInputElement>('input')!;
    const click = vi.spyOn(input, 'click');
    initFileFields();
    container.querySelector<HTMLButtonElement>('button')!.click();
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('does not forward the click when the input is inside the dropzone', () => {
    document.body.innerHTML = '<div data-tlx-file-field><div data-tlx-dropzone><input type="file"></div></div>';
    const input = document.querySelector<HTMLInputElement>('input')!;
    const click = vi.spyOn(input, 'click');
    initFileFields();
    input.click();
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('does not open the picker when a containing fieldset is disabled', () => {
    document.body.innerHTML = '<fieldset disabled><div data-tlx-file-field><input type="file"><div data-tlx-dropzone>Choose</div></div></fieldset>';
    const input = document.querySelector<HTMLInputElement>('input')!;
    const click = vi.spyOn(input, 'click');
    initFileFields();
    document.querySelector<HTMLElement>('[data-tlx-dropzone]')!.click();
    expect(click).not.toHaveBeenCalled();
  });

  it('keeps the drag state while moving between dropzone descendants', () => {
    document.body.innerHTML = '<div data-tlx-file-field><input type="file"><div data-tlx-dropzone><span>One</span><span>Two</span></div></div>';
    const dropzone = document.querySelector<HTMLElement>('[data-tlx-dropzone]')!;
    const children = dropzone.querySelectorAll('span');
    initFileFields();
    dropzone.dispatchEvent(new Event('dragenter', { bubbles: true, cancelable: true }));
    children[0]!.dispatchEvent(new MouseEvent('dragleave', { bubbles: true, relatedTarget: children[1] }));
    expect(dropzone.getAttribute('data-state')).toBe('dragover');
  });
