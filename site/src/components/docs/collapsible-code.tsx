'use client';

import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDownIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';

// The pre clips its overflow and does not hide it, because hidden makes the pre a scroll container.
// Then the sticky line numbers stick to the pre and not to the viewport, and they scroll away with the code.
// A max-height in px can transition, but none cannot. Thus, the expanded height is the height of the code, measured on the click.
// The scrollHeight of a pre that clips does not include its bottom padding. Thus, the pre is measured with no max-height.
// The second read applies the collapsed max-height again, so that the change to the expanded height is a transition.
function fullHeight(pre: HTMLPreElement) {
  pre.style.maxHeight = 'none';
  const { height } = pre.getBoundingClientRect();
  pre.style.maxHeight = '';
  pre.getBoundingClientRect();

  return height;
}

const preClasses =
  '[&_pre]:max-h-(--code-height) [&_pre]:overflow-y-clip [&_pre]:[mask-image:linear-gradient(to_bottom,#000_calc(100%-var(--code-fade)),transparent)] [&_pre]:transition-[max-height,--code-fade] [&_pre]:duration-200 [&_pre]:ease-out motion-reduce:[&_pre]:transition-none data-collapsed:[&_pre]:[--code-fade:3lh] data-collapsed:[&_pre]:[--code-height:calc(var(--code-padding)+12lh)]';

export function CollapsibleCode({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  function toggle() {
    const pre = ref.current?.querySelector('pre');

    if (!expanded && pre) {
      ref.current?.style.setProperty('--code-height', `${fullHeight(pre)}px`);
    }

    setExpanded(!expanded);
  }

  // The toggle is h-7 and extends half its height below the block. The bottom margin is the margin of a block plus this half.
  return (
    <div
      ref={ref}
      data-collapsed={!expanded || undefined}
      className={`relative mb-[calc(var(--spacing-block-gap)+--spacing(7)/2)] ${preClasses}`}
    >
      {children}
      <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 rounded-control bg-background">
        <Button
          variant="outline"
          size="sm"
          aria-expanded={expanded}
          className="group/toggle aria-expanded:bg-background aria-expanded:text-inherit aria-expanded:hover:bg-hover aria-expanded:hover:text-foreground"
          onClick={toggle}
        >
          {expanded ? 'Show less' : 'Show more'}
          <ChevronDownIcon
            data-icon="inline-end"
            className="size-4 transition-transform duration-200 ease-out group-aria-expanded/toggle:rotate-180 motion-reduce:transition-none"
          />
        </Button>
      </div>
    </div>
  );
}
