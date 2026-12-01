'use client';

import { cn } from 'cn';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Kbd } from '@/components/ui/kbd';
import { lineup } from '@/app/redesign/_board/lineup';

const root = '/redesign';

const links = [
  { key: '0', href: root, name: 'Overview' },
  ...lineup.map(({ id, index, name }) => ({ key: String(index), href: `${root}/${id}`, name })),
];

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

/** The links to the overview and to each candidate. The keys 0 to 6 go to them too. */
export function Switcher() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || isTyping(event.target)) return;
      const link = links.find(({ key }) => key === event.key);

      if (link) router.push(link.href);
    }

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router]);

  return (
    <nav aria-label="Candidates" className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
      {links.map(({ key, href, name }) => {
        const current = pathname === href;

        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'flex h-8 items-center gap-1.5 rounded-lg pr-2.5 pl-1.5 text-sm whitespace-nowrap text-muted-foreground hover:bg-hover hover:text-foreground',
              current && 'bg-accent text-foreground hover:bg-accent',
            )}
          >
            <Kbd>{key}</Kbd>
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
