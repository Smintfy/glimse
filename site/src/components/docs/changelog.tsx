import type { ReactNode } from 'react';
import { ChevronDownIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

// src/mdx/remark-read-more.mjs puts each long list of the changelog in these components.

export function ReadMore({ children }: { children: ReactNode }) {
  return (
    <Collapsible className="mb-4 [&_ul]:mb-0">
      {children}
      <CollapsibleTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            // The label starts at the left edge of the list. An open list keeps the fill for the hover only.
            className="group mt-2 -ml-2 aria-expanded:bg-transparent aria-expanded:hover:bg-muted"
          />
        }
      >
        <span className="group-aria-expanded:hidden">Read more</span>
        <span className="hidden group-aria-expanded:inline">Show less</span>
        <ChevronDownIcon
          data-icon="inline-end"
          className="size-4 transition-transform duration-200 ease-out group-aria-expanded:rotate-180 motion-reduce:transition-none"
        />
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
