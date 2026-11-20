import { afterEach } from 'vitest';

// Framework-neutral tests own plain-DOM fixtures; reset the document between
// cases without pulling in a React-oriented testing library.
afterEach(() => {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});
