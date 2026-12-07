import Link from 'next/link';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { nav, type NavItem } from '@/site';

function PagerLink({ item, direction }: { item: NavItem; direction: 'previous' | 'next' }) {
  const next = direction === 'next';

  return (
    <Link
      href={item.href}
      rel={next ? 'next' : 'prev'}
      className={`grid gap-1 rounded-xl shadow-edge p-4 text-inherit no-underline transition-[background-color] duration-120 ease-[ease] hover:bg-hover motion-reduce:transition-none ${next ? 'justify-items-end text-right sm:col-start-2' : ''}`}
    >
      <span className="flex items-center gap-1 text-[13px] text-muted-foreground">
        {!next && <ChevronLeftIcon className="size-4" />}
        {next ? 'Next' : 'Previous'}
        {next && <ChevronRightIcon className="size-4" />}
      </span>
      <span className="font-medium">{item.title}</span>
    </Link>
  );
}

export function Pager({ href }: { href: string }) {
  const index = nav.findIndex((item) => item.href === href);
  const previous = nav[index - 1];
  const next = nav[index + 1];

  return (
    <nav aria-label="Pages" className="mt-page grid gap-3 sm:grid-cols-2">
      {previous && <PagerLink item={previous} direction="previous" />}
      {next && <PagerLink item={next} direction="next" />}
    </nav>
  );
}
