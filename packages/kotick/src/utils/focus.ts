/** True when the focus came from the keyboard. A DOM without :focus-visible throws on the selector, and there each focus counts. */
export function hasKeyboardFocus(element: Element): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}
