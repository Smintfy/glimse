import Link from 'next/link';
import { DocsSearchIconButton, DocsSearchProvider } from '@/components/docs-search';
import { Logo } from '@/components/logo';
import { Nav, NavMenuButton } from '@/components/nav';
import { Toc } from '@/components/toc';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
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
      <SidebarProvider style={{ '--sidebar-width': '280px' }}>
        <DocsSearchProvider groups={searchGroups}>
          <Nav entries={navEntries} resources={resources} />
          <SidebarInset className="h-svh">
            <header className="flex h-bar shrink-0 items-center justify-between border-b bg-background px-4 md:hidden">
              <div className="flex items-center gap-2">
                <Link href="/" aria-label="kotick home" className="rounded-sm">
                  <Logo className="size-5" />
                </Link>
                <Separator orientation="vertical" className="mx-0.5 bg-input data-vertical:h-4 data-vertical:self-center" />
                <span className="text-sm text-muted-foreground">Docs</span>
              </div>
              <div className="-mr-1.5 flex items-center gap-1">
                <DocsSearchIconButton />
                <NavMenuButton />
              </div>
            </header>
            <div
              id={contentId}
              className="relative grid min-h-0 flex-1 group-data-mobile-open/sidebar-wrapper:invisible items-start overflow-y-auto [scrollbar-gutter:stable] scroll-pt-10 max-md:scroll-pt-6 xl:grid-cols-[minmax(0,1fr)_240px]"
            >
              <div className="min-w-0 px-12 pt-10 pb-16 max-lg:px-8 max-md:px-4 max-md:pt-6 max-md:pb-12">
                <div className="mx-auto max-w-2xl">{children}</div>
              </div>
              <Toc items={nav} scrollRootId={contentId} />
            </div>
          </SidebarInset>
        </DocsSearchProvider>
      </SidebarProvider>
    </>
  );
}
