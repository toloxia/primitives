/** Return a matching root before its matching descendants. */
export function queryIncludingRoot<T extends Element>(root: ParentNode, selector: string): T[] {
  const element = root as Element;
  const matches = typeof element.matches === 'function' && element.matches(selector);
  return [...(matches ? [element as T] : []), ...root.querySelectorAll<T>(selector)];
}
