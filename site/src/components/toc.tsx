'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Heading, NavItem } from '@/site';

const noHeadings: ReadonlyArray<Heading> = [];

const readingLinePercent = 30;

const everythingAbove = '100000px';

function useHeadingInView(headings: ReadonlyArray<Heading>): string | undefined {
  const [active, setActive] = useState<string>();

  useEffect(() => {
    const elements = headings.flatMap(({ id }) => document.getElementById(id) ?? []);

    const update = () => {
      const line = (window.innerHeight * readingLinePercent) / 100;
      setActive(elements.filter((element) => element.getBoundingClientRect().top < line).at(-1)?.id);
    };

    const observer = new IntersectionObserver(update, {
      rootMargin: `${everythingAbove} 0px -${100 - readingLinePercent}% 0px`,
    });

    for (const element of elements) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, [headings]);

  return active;
}

export function Toc({ items }: { items: ReadonlyArray<NavItem> }) {
  const pathname = usePathname();
  const headings = items.find((item) => item.href === pathname)?.headings ?? noHeadings;
  const active = useHeadingInView(headings);

  return (
    // The top padding puts the title level with the first link of the sidebar.
    <aside className="sticky top-0 max-h-svh overflow-y-auto pt-nav-start pb-12 pr-8 max-xl:hidden">
      {headings.length > 0 && (
        <nav aria-labelledby="toc-title">
          {/* The title is as tall as an item of the sidebar, so the two have the same center. */}
          <h2 id="toc-title" className="m-0 mb-3 flex h-7 items-center text-xs font-normal tracking-normal text-muted-foreground">
            On this page
          </h2>
          <ul className="flex flex-col border-l text-xs">
            {headings.map((heading) => (
              <li key={heading.id}>
                <a
                  href={`#${heading.id}`}
                  data-active={heading.id === active || undefined}
                  className={`-ml-px block border-l border-transparent py-1.25 text-muted-foreground no-underline hover:text-foreground data-active:border-primary data-active:text-foreground ${heading.depth === 3 ? 'pl-8' : 'pl-4'}`}
                >
                  {heading.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </aside>
  );
}
