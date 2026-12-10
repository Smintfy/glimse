/*
 * The server does not know the platform or the stored theme, so it cannot render the shortcut keys or the theme icon.
 * This function puts both on <html>, and CSS variants in site.css show the matching markup.
 * The root layout runs it as an inline script before the first paint, so nothing flashes.
 * It must not use imports or outer variables, because the script is its source text.
 */
export function applyDocumentAttributes() {
  const root = document.documentElement;

  if (/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)) {
    root.dataset.platform = 'apple';
  }

  try {
    root.dataset.themeChoice = localStorage.getItem('theme') ?? 'system';
  } catch {
    root.dataset.themeChoice = 'system';
  }
}

export const documentAttributesScript = `(${applyDocumentAttributes.toString()})()`;
