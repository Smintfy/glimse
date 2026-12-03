declare module '*.mdx' {
  import type { MDXContent } from 'mdx/types';

  const Content: MDXContent;
  export default Content;

  export const metadata: { title: string; description: string } | undefined;

  export const headings: ReadonlyArray<{ id: string; text: string; depth: 2 | 3 }>;

  export const links: ReadonlyArray<string>;

  /** Whether the page has `<PageAdapterTabs />`. The blocks of such a page leave out their own adapter menu. */
  export const adapterTabs: boolean;
}
