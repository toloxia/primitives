/**
 * Roving tabindex: exactly one item in the set is a tab stop.
 *
 * `active` receives `tabindex="0"`; every other item gets `tabindex="-1"`.
 * Call `move` from arrow-key handlers; the returned `items` accessor reflects
 * the current DOM so dynamically added entries join the set.
 */
export interface RovingSet {
  items(): HTMLElement[];
  active(): HTMLElement | undefined;
  focus(index: number): void;
  /** Move `+1` or `-1` (wrapping) from the active item and focus it. */
  step(delta: 1 | -1): void;
  sync(): void;
}
