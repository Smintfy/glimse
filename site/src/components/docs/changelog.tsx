import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

// src/mdx/remark-read-more.mjs puts each long list of the changelog in these components.

export function ReadMore({ children }: { children: ReactNode }) {
  return (
    <Collapsible className="mb-4 [&_ul]:mb-0">
      {children}
      <CollapsibleTrigger render={<Button variant="link" className="group h-auto px-0 pt-2 text-(--link) hover:text-foreground" />}>
        <span className="group-aria-expanded:hidden">Read more</span>
        <span className="hidden group-aria-expanded:inline">Show less</span>
      </CollapsibleTrigger>
    </Collapsible>
  );
}

export function ReadMoreRest({ children }: { children: ReactNode }) {
  return (
    <CollapsibleContent
      hiddenUntilFound
      className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none"
    >
      {children}
    </CollapsibleContent>
  );
}
