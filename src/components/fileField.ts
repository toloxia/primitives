import { queryIncludingRoot } from '../internal/query.ts';

/**
 * File field: a dropzone that drives a native `input[type="file"]`.
 *
 * Markup contract:
 *
 * ```html
 * <tlx-file-field>
 *   <tlx-file-field-input name="attachment" multiple></tlx-file-field-input>
 *   <tlx-file-field-dropzone>Drop files or click to browse</tlx-file-field-dropzone>
 * </tlx-file-field>
 * ```
 *
 * The dropzone forwards clicks to the input (so a button element stays
 * keyboard-activatable), marks `data-state="dragover"` while a drag is over
 * it, assigns dropped files to the input (honouring `multiple`), and
 * mirrors the input's own change events upward untouched.
 */

function initFileFields(root: ParentNode | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (root === undefined) return;
  for (const container of queryIncludingRoot<HTMLElement>(root, 'tlx-file-field, [data-tlx-file-field]')) {
    if (container.dataset.tlxFileFieldBound === 'true') continue;
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    const dropzone = container.querySelector<HTMLElement>('[data-tlx-dropzone]');
    if (input === null || dropzone === null) continue;
    container.dataset.tlxFileFieldBound = 'true';

    const disabled = () => input.matches(':disabled') || dropzone.matches(':disabled') || dropzone.getAttribute('aria-disabled') === 'true';

    dropzone.addEventListener('click', (event) => {
      if (disabled() || event.target === input) return;
      input.click();
    });

    // The dropzone is a button; dropping needs the native dragover default
    // cancelled or the browser navigates to the file.
    for (const type of ['dragenter', 'dragover'] as const) {
      dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        if (!disabled()) dropzone.setAttribute('data-state', 'dragover');
      });
    }
    dropzone.addEventListener('dragleave', (event) => {
      if (event.relatedTarget instanceof Node && dropzone.contains(event.relatedTarget)) return;
      dropzone.removeAttribute('data-state');
    });
    dropzone.addEventListener('drop', () => dropzone.removeAttribute('data-state'));

    dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      const files = event.dataTransfer?.files;
      if (disabled() || files === undefined || files.length === 0) return;
      let selected = files;
      if (!input.multiple && files.length > 1) {
        if (typeof DataTransfer === 'undefined') return;
        const transfer = new DataTransfer();
        const first = files[0];
        if (first === undefined) return;
        transfer.items.add(first);
        selected = transfer.files;
      }
      input.files = selected;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
}

export { initFileFields };
