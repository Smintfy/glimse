'use client';

import { ArrowUpRight, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { usePathname } from 'next/navigation';
import { DocsSearchButton } from '@/components/docs-search';
import { Logo } from '@/components/logo';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar';
import type { NavEntry, NavItem, NavSection, Resource } from '@/site';

const itemClassName =
  'h-7.5 px-3 text-[13px] font-normal text-secondary-foreground data-active:font-normal transition-[background-color] duration-120 ease-[ease] hover:bg-muted active:bg-muted data-active:hover:bg-accent motion-reduce:transition-none';

function NavGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SidebarGroup className="py-0">
      <SidebarGroupLabel className="mb-1 h-auto px-3 text-[13px] font-normal text-muted-foreground">{title}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="gap-0.5">{children}</SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function PageLink({ item }: { item: NavItem }) {
  const current = item.href === usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenuButton
      size="sm"
      isActive={current}
      render={<Link href={item.href} aria-current={current ? 'page' : undefined} />}
      className={itemClassName}
      onClick={() => setOpenMobile(false)}
    >
      <span>{item.title}</span>
    </SidebarMenuButton>
  );
}

function Section({ section }: { section: NavSection }) {
  const pathname = usePathname();
  const hasCurrentPage = section.items.some(({ href }) => href === pathname);
  const [open, setOpen] = useState(section.defaultOpen || hasCurrentPage);
  const [lastPathname, setLastPathname] = useState(pathname);

  // The pager or a link in the article can go to a page in a closed section.
  if (lastPathname !== pathname) {
    setLastPathname(pathname);

    if (hasCurrentPage) setOpen(true);
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} render={<SidebarMenuItem />}>
      <CollapsibleTrigger render={<SidebarMenuButton size="sm" className={itemClassName} />}>
        <span>{section.title}</span>
        <ChevronRight
          aria-hidden
          className="ml-auto size-3.5 text-muted-foreground transition-transform duration-120 ease-[ease] group-data-panel-open/menu-button:rotate-90 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent
        hiddenUntilFound
        className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-150 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none"
      >
        <SidebarMenuSub className="mt-0.5 mr-0 mb-1 ml-3 translate-x-0 gap-0.5 py-0 pr-0 pl-1">
          {section.items.map((item) => (
            <SidebarMenuSubItem key={item.href}>
              <PageLink item={item} />
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function Nav({ entries, resources }: { entries: readonly NavEntry[]; resources: readonly Resource[] }) {
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar className="group-data-[side=left]:border-r-0">
      <SidebarHeader className="gap-4 px-4 pt-9 pb-0 max-md:pt-4">
        <div className="flex items-center justify-between pl-3">
          <div className="flex items-center gap-2">
            <Link href="/" aria-label="kotick home" className="rounded-sm" onClick={() => setOpenMobile(false)}>
              <Logo className="size-5" />
            </Link>
            <Separator orientation="vertical" className="mx-0.5 bg-input data-vertical:h-4 data-vertical:self-center" />
            <span className="text-sm text-muted-foreground">Docs</span>
          </div>
          <ThemeSwitcher />
        </div>
        <DocsSearchButton />
      </SidebarHeader>
      <SidebarContent role="navigation" aria-label="Docs" className="scroll-fade-y gap-6 px-2 pt-4 pb-10">
        <SidebarGroup className="py-0">
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {entries.map((entry) =>
                'items' in entry ? (
                  <Section key={entry.title} section={entry} />
                ) : (
                  <SidebarMenuItem key={entry.href}>
                    <PageLink item={entry} />
                  </SidebarMenuItem>
                ),
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <NavGroup title="Resources">
          {resources.map((resource) => (
            <SidebarMenuItem key={resource.href}>
              {'headings' in resource ? (
                <PageLink item={resource} />
              ) : (
                <SidebarMenuButton
                  size="sm"
                  render={<a href={resource.href} target="_blank" rel="noopener" />}
                  className={itemClassName}
                >
                  <span>
                    {resource.title}
                    {resource.note && <span className="text-muted-foreground"> {resource.note}</span>}
                  </span>
                  <ArrowUpRight aria-hidden className="ml-auto size-3.5 text-muted-foreground" />
                </SidebarMenuButton>
              )}
            </SidebarMenuItem>
          ))}
        </NavGroup>
      </SidebarContent>
    </Sidebar>
  );
}
