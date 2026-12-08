import type { TlxSetupOptions } from './interfaces/setup.ts';

const THEME_SCHEMES: Record<string, string> = {
  light: 'light',
  dark: 'dark',
  auto: 'light dark',
};

let mediaListener: ((event: MediaQueryListEvent) => void) | undefined;
let activeMedia: MediaQueryList | undefined;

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
    if (activeMedia !== undefined && mediaListener !== undefined) {
      activeMedia.removeEventListener('change', mediaListener);
      activeMedia = undefined;
      mediaListener = undefined;
    }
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
      if (typeof media.addEventListener === 'function') {
        media.addEventListener('change', mediaListener);
        activeMedia = media;
      }
    }
  }

  if (options.position !== undefined) {
    const insets: [string, string, string, string] = TOAST_INSETS[options.position] ??
      TOAST_INSETS['bottom-right'] ?? ['auto', '16px', 'auto', '16px'];
    const [blockStart, blockEnd, inlineStart, inlineEnd] = insets;
    root.style.setProperty('--tlx-toast-block-start', blockStart);
    root.style.setProperty('--tlx-toast-block-end', blockEnd);
    root.style.setProperty('--tlx-toast-inline-start', inlineStart);
    root.style.setProperty('--tlx-toast-inline-end', inlineEnd);
  }

  if (options.autoInit === false) {
    root.setAttribute('data-tlx-no-autoinit', '');
  } else if (options.autoInit === true) {
    root.removeAttribute('data-tlx-no-autoinit');
  }
}

export type { TlxSetupOptions } from './interfaces/setup.ts';
