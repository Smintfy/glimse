'use client';

import { ChevronDownIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';

// The pre clips its overflow and does not hide it, because hidden makes the pre a scroll container.
// Then the sticky line numbers stick to the pre and not to the viewport, and they scroll away with the code.
const preClasses =
  'data-collapsed:[&_pre]:max-h-[calc(var(--code-padding)+12lh)] data-collapsed:[&_pre]:overflow-y-clip data-collapsed:[&_pre]:[mask-image:linear-gradient(to_bottom,#000_calc(100%-3lh),transparent)]';

// The docs layout scrolls the page in an element and not in the window.
function scrollContainer(element: HTMLElement) {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent;
  }

  return document.documentElement;
}

export function CollapsibleCode({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);

  function collapse(button: HTMLButtonElement) {
    const before = button.getBoundingClientRect().top;
    flushSync(() => setExpanded(false));
    scrollContainer(button).scrollBy(0, button.getBoundingClientRect().top - before);
  }

  return (
    <div data-collapsed={!expanded || undefined} className={`relative ${preClasses}`}>
      {children}
      <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 rounded-full bg-background">
        <Button
          variant="outline"
          size="sm"
          aria-expanded={expanded}
          className="group/toggle rounded-full text-[13px] aria-expanded:bg-background aria-expanded:text-inherit aria-expanded:hover:bg-hover aria-expanded:hover:text-foreground"
          onClick={(event) => (expanded ? collapse(event.currentTarget) : setExpanded(true))}
        >
          {expanded ? 'Show less' : 'Show more'}
          <ChevronDownIcon
            data-icon="inline-end"
            className="transition-transform duration-200 ease-out group-aria-expanded/toggle:rotate-180 motion-reduce:transition-none"
          />
        </Button>
      </div>
    </div>
  );
}
