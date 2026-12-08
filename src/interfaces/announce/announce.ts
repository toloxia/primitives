import type { AnnouncePoliteness } from '@primitives/types/announce/announce';

/**
 * Options for {@link announce}.
 */
export interface AnnounceOptions {
  /**
   * Whether the announcement interrupts the current utterance. Defaults to
   * `'polite'`.
   */
  politeness?: AnnouncePoliteness;

  /**
   * How long the message stays in the region before it is cleared, so a
   * later identical message is still a change worth announcing. Defaults to
   * 5000 ms.
   */
  timeout?: number;
}
