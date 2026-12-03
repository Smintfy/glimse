import 'server-only';
import type { MDXContent } from 'mdx/types';
import * as agentSkill from '@/content/docs/agent-skill.mdx';
import * as api from '@/content/docs/api.mdx';
import * as changelog from '@/content/docs/changelog.mdx';
import * as concepts from '@/content/docs/concepts.mdx';
import * as examples from '@/content/docs/examples.mdx';
import * as faq from '@/content/docs/faq.mdx';
import * as fixtures from '@/content/docs/fixtures.mdx';
import * as howItWorks from '@/content/docs/how-it-works.mdx';
import * as install from '@/content/docs/install.mdx';
import * as limitations from '@/content/docs/limitations.mdx';
import * as nextjs from '@/content/docs/nextjs.mdx';
import * as overview from '@/content/docs/overview.mdx';
import * as panel from '@/content/docs/panel.mdx';
import * as reducer from '@/content/docs/reducer.mdx';
import * as tests from '@/content/docs/tests.mdx';
import * as troubleshooting from '@/content/docs/troubleshooting.mdx';
import * as xstate from '@/content/docs/xstate.mdx';

export type Heading = { id: string; text: string; depth: 2 | 3 };

export type NavItem = { href: string; title: string; headings: ReadonlyArray<Heading> };

export type DocsPage = NavItem & {
  slug: string;
  description: string;
  markdownHref: string;
  adapterTabs: boolean;
  Content: MDXContent;
};

const docs = [
  ['install', install],
  ['concepts', concepts],
  ['how-it-works', howItWorks],
  ['reducer', reducer],
  ['xstate', xstate],
  ['panel', panel],
  ['fixtures', fixtures],
  ['api', api],
  ['nextjs', nextjs],
  ['tests', tests],
  ['troubleshooting', troubleshooting],
  ['limitations', limitations],
  ['faq', faq],
  ['agent-skill', agentSkill],
  ['changelog', changelog],
] as const;

type DocsSlug = (typeof docs)[number][0];

/** The examples page has its own route beside the demo pages under /docs/examples, so it is not in `docs`, the list of the [slug] route. */
export const examplesPage = docsPage('examples', examples, '/docs/examples', '/docs/examples.md');

export const demos = [
  { id: 'checkout', title: 'Checkout', backHref: '/docs/examples#checkout' },
  { id: 'onboarding', title: 'Onboarding', backHref: '/docs/examples#onboarding' },
] as const;

export type DemoId = (typeof demos)[number]['id'];

export const demoHref = (id: DemoId) => `/docs/examples/${id}`;

export const findDemo = (id: string) => demos.find((demo) => demo.id === id);

export const demoTitle = (demo: (typeof demos)[number]) => `${demo.title} example`;

function docsPage(
  slug: string,
  { metadata, headings, adapterTabs, default: Content }: typeof overview,
  href: string,
  markdownHref: string,
): DocsPage {
  if (!metadata?.title || !metadata.description) {
    throw new Error(`src/content/docs/${slug}.mdx must export metadata with a title and a description.`);
  }

  return { slug, href, title: metadata.title, description: metadata.description, markdownHref, adapterTabs, headings, Content };
}

export const overviewPage = docsPage('overview', overview, '/', '/index.md');

export const pitch = overviewPage.description;

export const pages: ReadonlyArray<DocsPage> = docs.map(([slug, module]) =>
  docsPage(slug, module, `/docs/${slug}`, `/docs/${slug}.md`),
);

export function findPage(slug: string): DocsPage | undefined {
  return pages.find((page) => page.slug === slug);
}

/** A group of pages that the reader opens and closes in the sidebar. The group of the current page is always open at first. */
export type NavSection = { title: string; defaultOpen: boolean; items: ReadonlyArray<NavItem> };

/** A row at the top level of the sidebar. */
export type NavEntry = NavItem | NavSection;

/** Links to other sites. They are not in `nav`, because the pager, the TOC, and the link check read only docs pages. */
/** The sidebar shows `note` after the title in a muted color, for example an old name of the site. */
export type ExternalLink = { href: string; title: string; note?: string };

/** A row of the Resources group in the sidebar: a docs page or a link to another site. */
export type Resource = NavItem | ExternalLink;

export const repoUrl = 'https://github.com/Smintfy/glimse';

const overviewItem: NavItem = { href: overviewPage.href, title: 'Overview', headings: overviewPage.headings };
const changelogItem = docsItem('changelog');
const agentSkillItem = docsItem('agent-skill');

export const resources: ReadonlyArray<Resource> = [
  changelogItem,
  { href: repoUrl, title: 'GitHub' },
  { href: 'https://www.npmjs.com/package/glimse', title: 'npm' },
  { href: 'https://x.com/smintfy', title: 'X', note: '(Twitter)' },
];

/** The nav data of a page. The sidebar is a client component, so it cannot get the MDX content of the page. */
function navItem({ href, title, headings }: NavItem): NavItem {
  return { href, title, headings };
}

function docsItem(slug: DocsSlug): NavItem {
  const page = findPage(slug);

  if (!page) {
    throw new Error(`No docs page has the slug ${slug}.`);
  }

  return navItem(page);
}

export const navEntries: ReadonlyArray<NavEntry> = [
  overviewItem,
  {
    title: 'Get started',
    defaultOpen: true,
    items: [docsItem('install'), agentSkillItem, docsItem('concepts'), navItem(examplesPage)],
  },
  {
    title: 'Guides',
    defaultOpen: false,
    items: [docsItem('reducer'), docsItem('xstate'), docsItem('fixtures'), docsItem('nextjs'), docsItem('tests')],
  },
  {
    title: 'Reference',
    defaultOpen: false,
    items: [docsItem('api'), docsItem('panel'), docsItem('how-it-works')],
  },
  {
    title: 'Help',
    defaultOpen: false,
    items: [docsItem('troubleshooting'), docsItem('limitations'), docsItem('faq')],
  },
];

export const nav: ReadonlyArray<NavItem> = [
  ...navEntries.flatMap((entry) => ('items' in entry ? entry.items : [entry])),
  ...resources.filter((resource) => 'headings' in resource),
];

/** The pages with an "On this page" list. The overview and the agent skill show no list. The headings of the changelog are only its versions, so it has no list. */
export const tocItems: ReadonlyArray<NavItem> = nav.filter((item) => item !== overviewItem && item !== changelogItem && item !== agentSkillItem);

const ids = new Map(nav.map(({ href, headings }) => [href, new Set(headings.map(({ id }) => id))]));

function brokenLink(href: string): string | undefined {
  const [path = '', id] = href.split('#');
  const pageIds = ids.get(path);

  if (pageIds === undefined) {
    return `no page has the path ${path}`;
  }

  if (id !== undefined && !pageIds.has(id)) {
    return `${path} has no H2 or H3 with the id "${id}"`;
  }

  return undefined;
}

const problems = [['overview', overview] as const, ['examples', examples] as const, ...docs].flatMap(([slug, { links }]) =>
  links.flatMap((href) => {
    const problem = brokenLink(href);

    return problem ? [`src/content/docs/${slug}.mdx links to ${href}, but ${problem}.`] : [];
  }),
);

if (problems.length > 0) {
  throw new Error(`The docs have broken links.\n${problems.map((line) => `- ${line}`).join('\n')}`);
}

export function checkedHref(href: string): string {
  const problem = brokenLink(href);

  if (problem) {
    throw new Error(`The link ${href} is broken: ${problem}.`);
  }

  return href;
}
