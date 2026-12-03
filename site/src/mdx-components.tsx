import { cn } from '@/lib/utils';
import type { MDXComponents } from 'mdx/types';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { AdapterTab, AdapterTabs, PageAdapterTabs } from '@/components/docs/adapter-tabs';
import { AgentPromptBlock } from '@/components/docs/agent-prompt';
import { CodeBlock, HighlightedCode } from '@/components/docs/code-block';
import { Agent, AgentSetup } from '@/components/docs/get-started';
import { Hero } from '@/components/docs/hero';
import { AppWindowIcon, BanIcon, DatabaseIcon, EyeOffIcon } from '@/components/icons';
import type { IconComponent } from '@/components/icons';
import { AdapterInstallTabs, InstallTabs } from '@/components/docs/install-tabs';
import type { InstallCommand } from '@/components/docs/install-tabs';
import { Prop, PropsTable } from '@/components/docs/props-table';
import { Shortcut } from '@/components/docs/shortcut';
import { Kbd } from '@/components/ui/kbd';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Adapter } from '@/content/adapters';
import { packageManagers } from '@/content/package-managers';
import { currentOrigin } from '@/content/current-origin';
import { CheckoutExample, CheckoutWindow } from '@/demo/checkout/example';
import { OnboardingWindow } from '@/demo/onboarding/example';
import { demoSources } from '@/components/demo/source';
import { checkedHref, demoHref } from '@/site';
import type { DemoId } from '@/site';

function DocLink({ href = '', children }: ComponentProps<'a'>) {
  return href.startsWith('/') ? <Link href={href}>{children}</Link> : <a href={href}>{children}</a>;
}

export function AnchorHeading({ as: Tag, id, children }: ComponentProps<'h2'> & { as: 'h2' | 'h3' }) {
  return (
    <Tag id={id}>
      <a href={`#${id}`} className="text-inherit no-underline hover:underline">
        {children}
      </a>
    </Tag>
  );
}

/** Each `###` heading in the children starts a step. The step number shows in a circle on the line at the left. */
function Steps({ children }: { children: ReactNode }) {
  return (
    <div className="ml-3 border-l pl-(--steps-indent) [--steps-indent:--spacing(6)] [counter-reset:step] [&>h3]:step">
      {children}
    </div>
  );
}

function installCommands(packages: string): Array<InstallCommand> {
  return packageManagers.map(({ manager, add }) => {
    const text = `${add} ${packages}`;

    return { manager, text, code: <HighlightedCode text={text} lang="bash" /> };
  });
}

/**
 * Give `packages` for one command, or an attribute for each adapter, such as `xstate="..." reducer="..."`. With an
 * attribute for each adapter, an `<AdapterTab>` child adds a note below the command of that adapter. Give `command`
 * for one command with no package manager tabs, such as an `npx` command.
 */
function Install(props: { packages: string } | { command: string } | (Record<Adapter, string> & { children?: ReactNode })) {
  if ('command' in props) {
    const code = <HighlightedCode text={props.command} lang="bash" />;

    return <InstallTabs commands={[{ manager: 'command', text: props.command, code }]} />;
  }

  if ('packages' in props) {
    return <InstallTabs commands={installCommands(props.packages)} />;
  }

  const commands: Record<Adapter, Array<InstallCommand>> = {
    xstate: installCommands(props.xstate),
    reducer: installCommands(props.reducer),
  };

  return <AdapterInstallTabs commands={commands}>{props.children}</AdapterInstallTabs>;
}

function AgentPrompt() {
  return <AgentPromptBlock origin={currentOrigin()} />;
}

// The install command and the agent prompt below the hero, in two rows.
function GetStarted() {
  return (
    <div className="mt-6 mb-16 grid gap-8">
      <InstallTabs commands={installCommands('glimse')} className="my-0" />
      <AgentSetup origin={currentOrigin()} />
    </div>
  );
}

const featureIcons = {
  'app-window': AppWindowIcon,
  ban: BanIcon,
  database: DatabaseIcon,
  'eye-off': EyeOffIcon,
} satisfies Record<string, IconComponent>;

/** A feature name with an icon on its first line. */
function Feature({ icon, children }: { icon: keyof typeof featureIcons; children: ReactNode }) {
  const Icon = featureIcons[icon];

  return (
    <span className="flex gap-2">
      <span className="flex h-lh shrink-0 items-center">
        <Icon className="size-4 text-foreground" />
      </span>
      <span>{children}</span>
    </span>
  );
}

function SiteLink({ path }: { path: `/${string}` }) {
  const href = `${currentOrigin()}${path}`;

  return <a href={href}>{href.replace(/^https?:\/\//, '')}</a>;
}

function CheckoutDemo() {
  return (
    <CheckoutExample fixturesHref={checkedHref('/docs/fixtures')} pageHref={demoHref('checkout')} sources={demoSources('checkout')} />
  );
}

const exampleWindows = { checkout: CheckoutWindow, onboarding: OnboardingWindow } satisfies Record<DemoId, typeof CheckoutWindow>;

/** The window of an example: the app beside the real overlay, and the source of its files. */
function ExampleWindow({ id }: { id: DemoId }) {
  const Window = exampleWindows[id];

  return <Window href={demoHref(id)} sources={demoSources(id)} />;
}

const components = {
  a: DocLink,
  pre: CodeBlock,
  h2: (props: ComponentProps<'h2'>) => <AnchorHeading as="h2" {...props} />,
  h3: (props: ComponentProps<'h3'>) => <AnchorHeading as="h3" {...props} />,
  // On a phone, a table is at least 240 px wide for each column and scrolls sideways. The browser gives the space to the columns with more text.
  table: ({ className, ...props }: ComponentProps<'table'>) => (
    <Table
      className={cn('max-sm:min-w-120 max-sm:has-[th:nth-child(3)]:min-w-180 max-sm:has-[th:nth-child(4)]:min-w-240', className)}
      {...props}
    />
  ),
  thead: TableHeader,
  tbody: TableBody,
  tr: TableRow,
  th: TableHead,
  td: TableCell,
  Kbd,
  Shortcut,
  InstallTabs: Install,
  AdapterTabs,
  AdapterTab,
  PageAdapterTabs,
  Agent,
  AgentPrompt,
  GetStarted,
  Hero,
  Feature,
  SiteLink,
  CheckoutDemo,
  ExampleWindow,
  PropsTable,
  Prop,
  Steps,
} satisfies MDXComponents;

export function useMDXComponents(): MDXComponents {
  return components;
}
