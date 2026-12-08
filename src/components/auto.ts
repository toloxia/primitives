/**
 * Self-initializing entry: `import "@toloxia-beta/primitives/components/auto"`
 * wires every component contract on the current document — and registers
 * the `tlx-*` element surface, so plain-HTML projects get the behaviors
 * without writing any script of their own.
 *
 * Single-page apps that swap DOM should call `initComponents(root)` from
 * the main entry instead; this module runs once at load. `setup({
 * autoInit: false })` (written before this module's DOMContentLoaded pass)
 * leaves binding to the app.
 */

import '../elements/index.ts';
import { initComponents } from './index.ts';

const bind = () => {
  if (document.documentElement.hasAttribute('data-tlx-no-autoinit')) return;
  initComponents();
};

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
}
