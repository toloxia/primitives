import type { TlxStateOf } from '@primitives/types/elements/registry';

export interface TlxSpec {
  /** ARIA role written as a plain attribute at bind time (never overwritten). */
  role?: string;
  /**
   * Default `tabindex` for composite items the behaviors focus
   * programmatically (`-1`: rovable or click-focusable, never a Tab stop
   * the container did not choose). Applied only when the author left no
   * `tabindex`.
   */
  tabindex?: string;
  /** Tag of the real native control a wrapper guarantees. */
  control?: string;
  /** Selector beyond the bare tag for finding an authored control. */
  pick?: string;
  /** Attributes forwarded host → control, both at bind time and on change. */
  forward?: string[];
  /**
   * Move the host's interactive contract onto the control, so the real
   * native element is the thing behaviors bind, rove, and announce:
   * `role`, `tabindex`, and the `data-value` / `data-panel` /
   * `data-activation` / `data-tlx-*` hints the behavior modules query.
   * `aria-*` moves as well but keeps a mirrored copy on the host, which is
   * what state selectors and Tailwind `aria-*:` variants match.
   *
   * `id`, `class`, `style` and other `data-*` hooks always stay on the
   * host, which remains the authoring and styling surface.
   *
   * Only for wrappers with no mirrored `state`: state writes `data-value`
   * onto the host, which a hoist pass would move out from under it.
   */
  hoist?: boolean;
  /**
   * Move the host's authored child content inside the created control
   * (button-like wrappers). Void controls (inputs) leave content in place.
   */
  wrap?: boolean;
  /** Guarantees applied to authored and created controls alike. */
  prepare?: (control: HTMLElement) => void;
  /** State mirrored control → host as `data-*` attributes. */
  state?: TlxStateOf;
  /** Boolean/valued attributes reflected control → host when state changes. */
  reflect?: string[];
  /** Use the host's visible text as the control's fallback accessible name. */
  nameFromContent?: boolean;
}
