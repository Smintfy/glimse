import { AppWindow, Braces, ChevronRight, Download, House, LifeBuoy } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { checkedHref } from '@/site';

export const metadata: Metadata = { title: 'Page not found' };

const links = [
  { href: checkedHref('/'), title: 'Overview', description: 'What kotick is, with a live preview', Icon: House },
  { href: checkedHref('/docs/install'), title: 'Installation', description: 'Package, overlay, and adapters', Icon: Download },
  { href: checkedHref('/docs/examples'), title: 'Examples', description: 'Checkout and onboarding apps', Icon: AppWindow },
  { href: checkedHref('/docs/api'), title: 'API', description: 'Props, exports, and types', Icon: Braces },
  { href: checkedHref('/docs/troubleshooting'), title: 'Troubleshooting', description: 'Warnings, missing machines, and resets', Icon: LifeBuoy },
];

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <header className="text-center">
          <p className="mb-6 text-5xl font-medium tracking-tight text-(--link) tabular-nums">404</p>
          <h1>Page not found</h1>
          <p className="mt-4 mb-2 text-muted-foreground">No page has this address. It may have moved.</p>
          <p className="mb-8 text-muted-foreground">Try one of these pages instead:</p>
        </header>
        <nav aria-label="Pages">
          <ul className="divide-y divide-input overflow-hidden rounded-xl shadow-edge">
            {links.map(({ href, title, description, Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex items-center gap-3 px-4 py-3 text-inherit no-underline transition-[background-color] duration-120 ease-[ease] hover:bg-muted focus-visible:-outline-offset-2 motion-reduce:transition-none"
                >
                  <Icon className="mt-0.5 size-4 shrink-0 self-start text-foreground" aria-hidden="true" />
                  <span className="grid min-w-0 flex-1">
                    <span className="font-medium text-foreground">{title}</span>
                    <span className="text-muted-foreground">{description}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
