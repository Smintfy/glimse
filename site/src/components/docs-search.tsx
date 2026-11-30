'use client';

import { FileTextIcon, HashIcon, SearchIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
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

export function DocsSearch({ groups }: { groups: readonly SearchGroup[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
    <>
      <Button
        variant="secondary"
        className="w-56 justify-between pr-1.5 pl-3 font-normal text-muted-foreground max-md:hidden lg:w-64"
        onClick={() => setOpen(true)}
      >
        Search documentation...
        <KbdGroup>
          <Kbd className="mx-0 bg-background shadow-edge"><ForPlatform apple="⌘" other="Ctrl" /></Kbd>
          <Kbd className="mx-0 bg-background shadow-edge">K</Kbd>
        </KbdGroup>
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Search documentation"
        className="md:hidden"
        onClick={() => setOpen(true)}
      >
        <SearchIcon />
      </Button>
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
    </>
  );
}
