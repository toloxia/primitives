declare const process: { env?: { NODE_ENV?: string } } | undefined;

/**
 * `true` when the package is compiled in development mode.
 *
 * Used to gate developer-experience warnings. Bundlers statically replace
 * `process.env.NODE_ENV`, which lets them tree-shake every `DEV` branch out of
 * production builds. In a browser without a bundler, `typeof process` is
 * guarded so the check degrades to production behavior instead of throwing.
 */
export const DEV: boolean =
  typeof process !== 'undefined' && process?.env?.NODE_ENV !== 'production';

/**
 * `true` when the code is running in a context with a DOM
 * (`typeof document !== 'undefined'`). `false` during server rendering and
 * in other non-browser runtimes.
 */
export const canUseDOM: boolean = typeof document !== 'undefined';
