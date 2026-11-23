/**
 * CDN setup: one call for the document-wide knobs, before or after the
 * components load.
 *
 * ```html
 * <script type="module" src="…/@toloxia-beta/primitives"></script>
 * <script>
 *   Tlx.setup({
 *     theme: "dark",            // "light" | "dark" | "auto" (default)
 *     position: "bottom-right", // toast viewport corner
 *     autoInit: false,          // bind markup yourself (default: bind on load)
 *     ui: "default",            // "raw" (default) | "default": link the
 *                               // optional house stylesheet for instant UI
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
  /**
   * Which surface ships: `raw` (default) is the unstyled product — every
   * behavior, zero paint, yours to style. `default` additionally links
   * the optional house stylesheet (`style/ui.css`), which dresses every
   * tlx-* element with the tokens and designs from the docs previews so
   * prototyping starts instantly; any rule in it is ordinary CSS and can
   * be overridden or replaced without touching behavior.
   */
  ui?: 'raw' | 'default';
}

const THEME_SCHEMES: Record<string, string> = {
  light: 'light',
  dark: 'dark',
  auto: 'light dark',
};

let mediaListener: ((event: MediaQueryListEvent) => void) | undefined;
let mediaAttached = false;

function resolveTheme(theme: 'light' | 'dark' | 'auto'): 'light' | 'dark' {
  if (theme !== 'auto' || typeof matchMedia !== 'function') {
    return theme === 'dark' ? 'dark' : 'light';
  }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const TOAST_INSETS: Record<string, [string, string, string, string]> = {
  // [block-start, block-end, inline-start, inline-end]
  'bottom-right': ['auto', '16px', 'auto', '16px'],
  'bottom-left': ['auto', '16px', '16px', 'auto'],
  'top-right': ['16px', 'auto', 'auto', '16px'],
  'top-left': ['16px', 'auto', '16px', 'auto'],
};

export function setup(options: TlxSetupOptions = {}): void {
  const root = document.documentElement;

  if (options.theme !== undefined) {
    root.setAttribute('data-tlx-theme', options.theme);
    root.style.setProperty('color-scheme', THEME_SCHEMES[options.theme] ?? 'light dark');
    // The resolved value rides along for authors who want the concrete
    // current mode without re-reading the media query.
    root.setAttribute('data-tlx-theme-mode', resolveTheme(options.theme));

    if (options.theme === 'auto' && typeof matchMedia === 'function') {
      const media = matchMedia('(prefers-color-scheme: dark)');
      mediaListener = () => {
        root.setAttribute('data-tlx-theme-mode', media.matches ? 'dark' : 'light');
      };
      if (!mediaAttached && typeof media.addEventListener === 'function') {
        media.addEventListener('change', mediaListener);
        mediaAttached = true;
      }
    }
  }

  if (options.position !== undefined) {
    const insets: [string, string, string, string] =
      TOAST_INSETS[options.position] ?? TOAST_INSETS['bottom-right'] ?? ['auto', '16px', 'auto', '16px'];
    const [blockStart, blockEnd, inlineStart, inlineEnd] = insets;
    root.style.setProperty('--tlx-toast-block-start', blockStart);
    root.style.setProperty('--tlx-toast-block-end', blockEnd);
    root.style.setProperty('--tlx-toast-inline-start', inlineStart);
    root.style.setProperty('--tlx-toast-inline-end', inlineEnd);
  }

  if (options.autoInit === false) {
    root.setAttribute('data-tlx-no-autoinit', '');
  }

  if (options.ui === 'default') {
    const linkId = 'tlx-default-ui';
    if (document.getElementById(linkId) === null) {
      try {
        // Resolves against this module's URL, so the CDN, a bundler, and a
        // local /style folder all find their own copy. Failure leaves the
        // document untouched: importing the stylesheet by hand still works.
        const href = new URL('../style/ui.css', import.meta.url).href;
        const link = document.createElement('link');
        link.id = linkId;
        link.rel = 'stylesheet';
        link.href = href;
        document.head.append(link);
      } catch {
        /* not a module context: link the stylesheet yourself */
      }
    }
  }
}
