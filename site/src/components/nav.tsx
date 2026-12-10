'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { IconSwap } from '@/components/icon-swap';
import { MenuIcon, XIcon } from '@/components/icons';
import { Wordmark } from '@/components/logo';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar';
import type { NavEntry, NavItem, NavSection, Resource } from '@/site';

const menuId = 'docs-menu';

// Only the text color marks the hover and the current page, so the text aligns with the logo.
const itemClassName =
  'h-7 px-0 text-ui font-normal max-md:h-8 max-md:text-sm text-muted-foreground transition-colors duration-150 ease-out hover:bg-transparent hover:text-foreground active:bg-transparent active:text-foreground data-active:bg-transparent data-active:font-normal data-active:text-foreground data-open:hover:bg-transparent data-open:hover:text-foreground motion-reduce:transition-none';

function NavGroup({ children }: { children: ReactNode }) {
  return (
    <SidebarGroup className="p-0">
      <SidebarGroupContent>
        <SidebarMenu>{children}</SidebarMenu>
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

    if (hasCurrentPage) {
      setOpen(true);
    }
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen} render={<SidebarMenuItem />}>
      <CollapsibleTrigger render={<SidebarMenuButton size="sm" className={itemClassName} />}>
        <span>{section.title}</span>
      </CollapsibleTrigger>
      <CollapsibleContent
        hiddenUntilFound
        className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-150 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none"
      >
        <SidebarMenuSub className="mx-0 translate-x-0 gap-0 border-l-0 py-0 pr-0 pl-6">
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

/** Opens and closes the menu below the bar on small screens. */
export function NavMenuButton() {
  const { openMobile, toggleSidebar } = useSidebar();

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      data-sidebar="trigger"
      className="aria-expanded:bg-transparent aria-expanded:hover:bg-muted"
      aria-expanded={openMobile}
      aria-controls={menuId}
      onClick={toggleSidebar}
    >
      <IconSwap swapped={openMobile} from={<MenuIcon />} to={<XIcon />} />
      <span className="sr-only">Menu</span>
    </Button>
  );
}

export function Nav({ entries, resources }: { entries: ReadonlyArray<NavEntry>; resources: ReadonlyArray<Resource> }) {
  const { setOpenMobile } = useSidebar();

  // The sidebar is fixed, so it moves with the centered layout of the docs. The 50% of a fixed box is the viewport without the scrollbar.
  return (
    <Sidebar id={menuId} className="group-data-[side=left]:border-r-0 data-[side=left]:left-[max(0px,calc(50%-var(--container-7xl)/2))]">
      {/* The bar of the docs shows the logo on small screens. */}
      <SidebarHeader className="px-6 pt-nav-inset pb-0 max-md:hidden">
        {/* With -mr-1.5, the theme icon aligns with the right edge of the menu. */}
        <div className="-mr-1.5 flex h-nav-row items-center justify-between">
          <Link href="/" aria-label="glimse home" className="rounded-sm" onClick={() => setOpenMobile(false)}>
            <Wordmark className="h-3.5 w-14 text-foreground" />
          </Link>
          <ThemeSwitcher />
        </div>
      </SidebarHeader>
      <SidebarContent role="navigation" aria-label="Docs" className="scroll-fade-y gap-12 px-6 pt-nav-inset pb-12 max-md:px-4 max-md:pt-4">
        <NavGroup>
          {entries.map((entry) =>
            'items' in entry ? (
              <Section key={entry.title} section={entry} />
            ) : (
              <SidebarMenuItem key={entry.href}>
                <PageLink item={entry} />
              </SidebarMenuItem>
            ),
          )}
        </NavGroup>
        <NavGroup>
          {resources.map((resource) => (
            <SidebarMenuItem key={resource.href}>
              {'headings' in resource ? (
                <PageLink item={resource} />
              ) : (
                <SidebarMenuButton
                  size="sm"
                  // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- The menu button renders its children into the link.
                  render={<a href={resource.href} target="_blank" rel="noopener" />}
                  className={itemClassName}
                >
                  <span>
                    {resource.title}
                    {resource.note && <span className="text-muted-foreground"> {resource.note}</span>}
                  </span>
                </SidebarMenuButton>
              )}
            </SidebarMenuItem>
          ))}
        </NavGroup>
      </SidebarContent>
      <SidebarFooter className="flex-row justify-end px-4 py-3 md:hidden">
        <ThemeSwitcher />
      </SidebarFooter>
    </Sidebar>
  );
}
