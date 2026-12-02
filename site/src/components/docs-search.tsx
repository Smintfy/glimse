'use client';

import { FileTextIcon, HashIcon, SearchIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createContext, type ReactNode, use, useEffect, useState } from 'react';
import { ForPlatform } from '@/components/docs/shortcut';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { useSidebar } from '@/components/ui/sidebar';
import type { Heading, NavItem, SearchGroup } from '@/site';

type Result = { kind: 'page'; page: NavItem } | { kind: 'heading'; page: NavItem; heading: Heading };

function includesAll(text: string, words: readonly string[]): boolean {
  const lower = text.toLowerCase();

  return words.every((word) => lower.includes(word));
}

// Headings show only after the reader types, so the empty dialog lists only the pages.
function search(items: readonly NavItem[], query: string): Result[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);

  return items.flatMap((page): Result[] => [
    ...(includesAll(page.title, words) ? [{ kind: 'page' as const, page }] : []),
    ...(words.length > 0
      ? page.headings
          .filter((heading) => includesAll(heading.text, words))
          .map((heading) => ({ kind: 'heading' as const, page, heading }))
      : []),
  ]);
}

const hasPage = (results: readonly Result[]) => results.some((result) => result.kind === 'page');

const OpenSearch = createContext<(() => void) | null>(null);

function useOpenSearch(): () => void {
  const openSearch = use(OpenSearch);

  if (!openSearch) throw new Error('A search button must be inside DocsSearchProvider.');

  return openSearch;
}

/**
 * Own the search dialog and the Cmd/Ctrl+K shortcut. The dialog is outside the sidebar, because the mobile sidebar
 * unmounts when it closes. The search closes the mobile sidebar before it opens, so only one modal is open.
 */
export function DocsSearchProvider({ groups, children }: { groups: readonly SearchGroup[]; children: ReactNode }) {
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpenMobile(false);
        setOpen((value) => !value);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpenMobile]);

  const openSearch = () => {
    setOpenMobile(false);
    setOpen(true);
  };

  const onOpenChange = (value: boolean) => {
    setOpen(value);

    if (!value) setQuery('');
  };

  // A group that has a match in a page title goes first, so the page that the reader names is at the top.
  const sections = groups
    .map((group) => ({ group, results: search(group.items, query) }))
    .filter(({ results }) => results.length > 0)
    .sort((a, b) => Number(hasPage(b.results)) - Number(hasPage(a.results)));

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <OpenSearch value={openSearch}>
      {children}
      <CommandDialog
        open={open}
        onOpenChange={onOpenChange}
        title="Search documentation"
        description="Find a page or a section."
        className="sm:max-w-xl"
      >
        <Command shouldFilter={false}>
          <CommandInput placeholder="Search pages and sections..." value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            {sections.map(({ group, results }) => (
              <CommandGroup key={group.title ?? ''} heading={group.title}>
                {results.map((result) =>
                  result.kind === 'page' ? (
                    <CommandItem key={result.page.href} value={result.page.href} onSelect={() => go(result.page.href)}>
                      <FileTextIcon className="text-muted-foreground" />
                      {result.page.title}
                    </CommandItem>
                  ) : (
                    <CommandItem
                      key={`${result.page.href}#${result.heading.id}`}
                      value={`${result.page.href}#${result.heading.id}`}
                      onSelect={() => go(`${result.page.href}#${result.heading.id}`)}
                    >
                      <HashIcon className="text-muted-foreground" />
                      {result.heading.text}
                      <CommandShortcut className="tracking-normal">{result.page.title}</CommandShortcut>
                    </CommandItem>
                  ),
                )}
              </CommandGroup>
            ))}
          </CommandList>
          <div className="flex items-center gap-2 border-t px-4 py-2.5 text-xs text-muted-foreground">
            <Kbd className="mx-0 bg-background shadow-edge">↵</Kbd>
            Go to page
          </div>
        </Command>
      </CommandDialog>
    </OpenSearch>
  );
}

export function DocsSearchButton() {
  const openSearch = useOpenSearch();

  return (
    <Button
      variant="outline"
      className="w-full justify-between pr-1.5 pl-3 text-[0.8rem] font-normal text-muted-foreground transition-[box-shadow] duration-150 ease-out hover:bg-background hover:text-muted-foreground hover:shadow-[0_0_0_1px_oklch(0_0_0/0.2),0_1px_2px_var(--shadow-drop)] dark:shadow-[0_0_0_1px_oklch(1_0_0/0.22),0_1px_2px_var(--shadow-drop)] dark:hover:shadow-[0_0_0_1px_oklch(1_0_0/0.34),0_1px_2px_var(--shadow-drop)] motion-reduce:transition-none"
      onClick={openSearch}
    >
      Search...
      <KbdGroup className="max-md:hidden">
        <Kbd className="mx-0"><ForPlatform apple="⌘" other="Ctrl" /></Kbd>
        <Kbd className="mx-0">K</Kbd>
      </KbdGroup>
    </Button>
  );
}

export function DocsSearchIconButton() {
  const openSearch = useOpenSearch();

  return (
    <Button variant="ghost" size="icon-sm" aria-label="Search documentation" onClick={openSearch}>
      <SearchIcon />
    </Button>
  );
}
