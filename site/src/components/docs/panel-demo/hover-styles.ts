// A script cannot trigger :hover or :active, so the demo marks its target with data attributes.
// This module copies each :hover and :active rule of the overlay with those attributes in place of the pseudo-classes.

export const HOVER_ATTRIBUTE = 'data-demo-hover';
export const ACTIVE_ATTRIBUTE = 'data-demo-active';

/**
 * The sheets that hold the copies already.
 * In development the overlay replaces the text of its <style> when the styles change.
 * That makes a new sheet with no copies, which this set does not hold.
 */
const mirrored = new WeakSet<CSSStyleSheet>();

function isStyleRule(rule: CSSRule): rule is CSSStyleRule {
  return rule instanceof CSSStyleRule;
}

function isGroupingRule(rule: CSSRule): rule is CSSGroupingRule {
  return rule instanceof CSSGroupingRule;
}

function copiesOf(rule: CSSRule): Array<string> {
  if (isGroupingRule(rule)) {
    const copies = Array.from(rule.cssRules).flatMap(copiesOf);

    // A condition that is not about hover, such as reduced motion, stays on the copy.
    return rule instanceof CSSMediaRule && !rule.conditionText.includes('hover')
      ? copies.map((copy) => `@media ${rule.conditionText}{${copy}}`)
      : copies;
  }

  if (!isStyleRule(rule) || !/:hover|:active/.test(rule.selectorText)) {
    return [];
  }

  const selector = rule.selectorText.replaceAll(':hover', `[${HOVER_ATTRIBUTE}]`).replaceAll(':active', `[${ACTIVE_ATTRIBUTE}]`);

  return [`${selector}{${rule.style.cssText}}`];
}

/**
 * Inserts the copies of each top-level rule right after it.
 * The copies of the rules in `@media (hover: hover)` go outside that rule, so a phone shows them too.
 */
export function mirrorHoverStyles(root: ShadowRoot): void {
  const sheet = root.querySelector('style')?.sheet;

  if (!sheet || mirrored.has(sheet)) {
    return;
  }

  mirrored.add(sheet);

  for (let index = sheet.cssRules.length - 1; index >= 0; index--) {
    const copies = copiesOf(sheet.cssRules[index]);

    for (const copy of copies.reverse()) {
      sheet.insertRule(copy, index + 1);
    }
  }
}
