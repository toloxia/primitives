/**
 * Shared machinery for the unstyled component behaviors.
 *
 * The contract across every component: ARIA attributes carry state
 * (`aria-expanded`, `aria-selected`, `aria-checked`, `aria-disabled`),
 * `data-state="open|closed"` marks poppable parts, and nothing here ships styles.
 */

/** The open/closed marker every poppable part exposes. */
export type DataState = 'open' | 'closed';
