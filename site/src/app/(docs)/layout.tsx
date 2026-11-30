import Link from 'next/link';
import { DocsSearch } from '@/components/docs-search';
import { Logo } from '@/components/logo';
import { Nav } from '@/components/nav';
import { SocialLinks } from '@/components/social-links';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Toc } from '@/components/toc';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { nav, navEntries, resources, searchGroups } from '@/site';

const contentId = 'content';

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        className="absolute -top-[100px] left-4 z-20 rounded-lg bg-foreground px-3 py-2 text-background focus:top-4"
        href={`#${contentId}`}
      >
        Skip to content
      </a>
      <SidebarProvider className="flex-col" style={{ '--sidebar-width': '240px' }}>
        <header className="flex h-bar shrink-0 items-center justify-between border-b bg-background px-7 max-md:px-4">
          <div className="flex items-center gap-2">
            <Link href="/" aria-label="kotick home" className="rounded-sm">
              <Logo className="size-5" />
            </Link>
            <Separator orientation="vertical" className="mx-0.5 bg-input data-vertical:h-4 data-vertical:self-center" />
            <span className="text-sm text-muted-foreground">Docs</span>
          </div>
          <div className="-mr-1.5 flex items-center gap-2">
            <DocsSearch groups={searchGroups} />
            <Separator orientation="vertical" className="mx-1 bg-input data-vertical:h-4 data-vertical:self-center" />
            <div className="flex items-center gap-2 max-md:hidden">
              <ThemeSwitcher />
              <SocialLinks />
            </div>
            <SidebarTrigger className="md:hidden" />
          </div>
        </header>
        <div className="flex min-h-0 flex-1">
          <Nav entries={navEntries} resources={resources} />
          <SidebarInset className="h-[calc(100svh-var(--spacing-bar))]">
            <div
              id={contentId}
              className="relative grid min-h-0 flex-1 items-start overflow-y-auto [scrollbar-gutter:stable] scroll-pt-4.5 max-md:scroll-pt-6 xl:grid-cols-[minmax(0,1fr)_240px]"
            >
              <div className="min-w-0 px-12 pt-4.5 pb-16 max-lg:px-8 max-md:px-4 max-md:pt-6 max-md:pb-12">
                <div className="mx-auto max-w-2xl">{children}</div>
              </div>
              <Toc items={nav} scrollRootId={contentId} />
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </>
  );
}
