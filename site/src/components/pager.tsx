import Link from 'next/link';
import { ArrowLeftIcon, ArrowRightIcon } from '@/components/icons';
import { nav } from '@/site';
import type { NavItem } from '@/site';

function PagerLink({ item, direction }: { item: NavItem; direction: 'previous' | 'next' }) {
  const next = direction === 'next';
  const Icon = next ? ArrowRightIcon : ArrowLeftIcon;

  return (
    <Link
      href={item.href}
      rel={next ? 'next' : 'prev'}
      className={`flex items-center gap-4 rounded-xl bg-background shadow-edge px-4 py-3 text-inherit no-underline transition-[background-color] duration-120 ease-[ease] hover:bg-hover motion-reduce:transition-none ${next ? 'flex-row-reverse text-left sm:col-start-2' : 'text-right'}`}
    >
      <Icon className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 font-normal">
        {next ? 'Next' : 'Previous'}: {item.title}
      </span>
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
