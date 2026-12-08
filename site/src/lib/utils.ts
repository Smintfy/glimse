import { createCn } from 'cn/config';

// The cn package knows only the default theme of Tailwind. It reads text-ui as a color, so it keeps text-sm beside text-ui and drops the text color.
// When you add a token to site.css, add it to this list too.
export const cn = createCn({
  extend: {
    theme: {
      text: ['ui'],
      leading: ['body', 'heading'],
      tracking: ['body', 'heading'],
      radius: ['control', 'control-xs'],
      container: ['content', 'sidebar'],
      spacing: ['bar', 'text', 'block-gap', 'h3', 'h2', 'page', 'nav-inset', 'nav-row', 'nav-start', 'column-top'],
      shadow: ['hairline', 'edge', 'tab-mark'],
      ease: ['out-strong', 'in-out-strong'],
      // tw-animate-css adds these animations to the theme.
      animate: ['in', 'out', 'accordion-down', 'accordion-up', 'collapsible-down', 'collapsible-up', 'caret-blink'],
    },
  },
});
