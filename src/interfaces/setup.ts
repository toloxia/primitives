/**
 * Setup: one call for the document-wide knobs, before or after the
 * components load.
 *
 * ```html
 * <script type="module">
 *   import { setup } from '@toloxia-beta/primitives';
 *   setup({
 *     theme: "dark",            // "light" | "dark" | "auto" (default)
 *     position: "bottom-right", // toast viewport corner
 *     autoInit: false,          // bind markup yourself (default: bind on load)
 *   });
 * </script>
 * ```
 *
 * What setup writes, and nothing more:
 *
 * - `theme` sets `data-tlx-theme` and `color-scheme` on `<html>`. "auto"
 *   follows `prefers-color-scheme` through a media listener. The token
 *   values themselves are the author's (or the docs token stylesheet's):
 *   the package ships no colors.
 * - `position` is the default corner toast regions use when they do not
 *   place themselves, written as four inset custom properties
 *   (`--tlx-toast-block-start` / `-block-end` / `-inline-start` /
 *   `-inline-end`) that a viewport stylesheet maps onto inset properties
 *   with `16px` on the chosen sides and `auto` on the rest.
 * - `autoInit: false` leaves `data-tlx-no-autoinit` on `<html>` so the
 *   load-time `initComponents()` pass skips the document; call
 *   `initComponents(root)` yourself wherever your markup lands.
 *
 * There is no `apiKey`: this package talks to nothing.
 */

export interface TlxSetupOptions {
  /** `light`, `dark`, or `auto` (follow `prefers-color-scheme`). */
  theme?: 'light' | 'dark' | 'auto';
  /** Default corner for toast regions that do not place themselves. */
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  /** Bind declarative markup on load (default true). */
  autoInit?: boolean;
}
