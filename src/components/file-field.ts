/**
 * File field: a dropzone that drives a native `input[type="file"]`.
 *
 * Markup contract:
 *
 * ```html
 * <div data-tlx-file-field>
 *   <input type="file" name="attachment" multiple />
 *   <button type="button" data-tlx-dropzone>
 *     Drop files or click to browse
 *   </button>
 * </div>
 * ```
 *
 * The dropzone forwards clicks to the input (so a button element stays
 * keyboard-activatable), marks `data-state="dragover"` while a drag is over
 * it, assigns dropped files to the input (honouring `multiple`), and
 * mirrors the input's own change events upward untouched.
 */

function initFileFields(root: ParentNode = document): void {
  for (const container of root.querySelectorAll<HTMLElement>('tlx-file-field, [data-tlx-file-field]')) {
    if (container.dataset.tlxFileFieldBound === 'true') continue;
    container.dataset.tlxFileFieldBound = 'true';

    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    const dropzone = container.querySelector<HTMLElement>('[data-tlx-dropzone]');
    if (input === null || dropzone === null) continue;

    dropzone.addEventListener('click', () => {
      input.click();
    });

    // The dropzone is a button; dropping needs the native dragover default
    // cancelled or the browser navigates to the file.
    for (const type of ['dragenter', 'dragover'] as const) {
      dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        dropzone.setAttribute('data-state', 'dragover');
      });
    }
    for (const type of ['dragleave', 'drop'] as const) {
      dropzone.addEventListener(type, () => dropzone.removeAttribute('data-state'));
    }

    dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      const files = event.dataTransfer?.files;
      if (files === undefined || files.length === 0) return;
      input.files = files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
}

export { initFileFields };
