import glimse from 'glimse/package.json';
import type { MDXComponents } from 'mdx/types';
import type { ComponentProps } from 'react';
import { PageAdapterTabsProvider } from '@/components/docs/adapter-tabs';
import { ReadMore, ReadMoreRest } from '@/components/docs/changelog';
import { PageActions } from '@/components/page-actions';
import { Pager } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { pageMarkdown, skillMarkdown } from '@/content/markdown';
import { AnchorHeading } from '@/mdx-components';
import type { DocsPage } from '@/site';

/** In the changelog, a first version that is not the version of the glimse package is the next release. */
function changelogComponents(page: DocsPage): MDXComponents | undefined {
  const next = page.headings[0]?.text;

  if (page.slug !== 'changelog') {
    return undefined;
  }

  if (next === undefined || next === glimse.version) {
    return { ReadMore, ReadMoreRest };
  }

  return {
    ReadMore,
    ReadMoreRest,
    h2: ({ children, ...props }: ComponentProps<'h2'>) => (
      <AnchorHeading as="h2" {...props}>
        {children}
        {children === next && (
          <Badge variant="secondary" className="ml-2 align-middle">
            Not released yet
          </Badge>
        )}
      </AnchorHeading>
    ),
  };
}

export async function DocsArticle({ page }: { page: DocsPage }) {
  return (
    <>
      <article className="prose">
        {/* The overview starts with the <Hero> of its content. */}
        {page.slug !== 'overview' && (
          <header className="mb-8">
            <h1 className="mb-3">{page.title}</h1>
            <PageActions
              copy={page.slug === 'agent-skill' ? { label: 'Copy skill', text: await skillMarkdown() } : { label: 'Copy page', text: await pageMarkdown(page) }}
              markdownHref={page.markdownHref}
            />
          </header>
        )}
        <PageAdapterTabsProvider enabled={page.adapterTabs}>
          <page.Content components={changelogComponents(page)} />
        </PageAdapterTabsProvider>
      </article>
      <Pager href={page.href} />
    </>
  );
}
