'use client';

import { cn } from '@/lib/utils';
import { useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Glimse } from 'glimse';
import type { FixturesInput } from 'glimse';
import { CopyButton } from '@/components/copy-button';
import { AdapterSwitch, useAdapter } from '@/components/docs/adapter-tabs';
import { barTab } from '@/components/docs/bar-tab';
import { codeSurface } from '@/components/docs/code-surface';
import { FileIcon } from '@/components/docs/file-icon';
import { ExternalLinkIcon, RotateCcwIcon } from '@/components/icons';
import { OverlayDock } from '@/components/overlay-dock';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { Adapter } from '@/content/adapters';
import type { DemoSources } from '@/components/demo/source';

const keepInLayout = (props: ComponentProps<'div'>) => <div {...props} hidden={false} />;

type DemoWindowProps = {
  apps: Record<Adapter, ReactNode>;
  fixtures: FixturesInput;
  href: string;
  sources: DemoSources;
  /** The least height of the preview. Make it fit the tallest step of the app, so the window keeps its size between the steps. */
  minHeight?: string;
};

// The default least height is the 48px above the dock, and the 460px of the open overlay: the toolbar, a machine page and the margins.
export function DemoWindow({ apps, fixtures, href, sources, minHeight = 'min-h-127' }: DemoWindowProps) {
  const [adapter] = useAdapter();
  const source = sources[adapter];
  const [run, setRun] = useState(0);
  const [view, setView] = useState<'preview' | 'code'>('preview');
  const [fileName, setFileName] = useState(source.files[0].name);
  const file = source.files.find(({ name }) => name === fileName) ?? source.files[0];

  return (
    <Tabs value={view} onValueChange={setView} render={<figure />} className="not-prose my-6 gap-4">
      <div className="flex items-center gap-2">
        <AdapterSwitch align="start" />
        <TabsList aria-label="View" activateOnFocus className="ml-auto">
          <TabsTrigger value="preview">
            Preview
          </TabsTrigger>
          <TabsTrigger value="code">
            Code
          </TabsTrigger>
        </TabsList>
      </div>
      {/* The preview is a window with an edge. The code is a code block, like the code blocks of the docs. */}
      <div className={cn('relative rounded-xl', view === 'code' ? codeSurface : 'shadow-edge')}>
        {view === 'preview' && (
          <div className="absolute top-2 right-2 z-10 flex gap-1 text-muted-foreground">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Open in a new tab"
                    nativeButton={false}
                    // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- The Button passes its aria-label to the link.
                    render={<a href={href} target="_blank" rel="noreferrer" />}
                  />
                }
              >
                <ExternalLinkIcon />
              </TooltipTrigger>
              <TooltipContent>Open in a new tab</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Reset" onClick={() => setRun(run + 1)} />}>
                <RotateCcwIcon />
              </TooltipTrigger>
              <TooltipContent>Reset</TooltipContent>
            </Tooltip>
          </div>
        )}
        {/* The demo apps use the compact text-sm line height of an app, not the line height of the docs text. */}
        <TabsContent
          value="preview"
          keepMounted
          render={keepInLayout}
          className={cn('relative flex flex-col px-6 pt-12 pb-24 text-sm data-hidden:opacity-0', minHeight)}
        >
          <div key={run} className="mx-auto flex w-full max-w-[360px] flex-1 flex-col">
            {apps[adapter]}
          </div>
          <OverlayDock className="pointer-events-none absolute inset-x-0 top-12 bottom-0" overlay={(dock) => <Glimse portalTarget={dock} fixtures={fixtures} />} />
        </TabsContent>
        <TabsContent value="code" tabIndex={-1} className="absolute inset-0 text-sm">
          <Tabs value={fileName} onValueChange={setFileName} className="size-full gap-0">
            <div className="flex items-center gap-2 p-2">
              {/* The list scrolls, so it clips what is outside it. The padding keeps the ring and the shadow of the active tab inside, and the margin keeps the layout. */}
              <TabsList
                aria-label="File"
                activateOnFocus
                indicator={false}
                className="scroll-fade-x -m-1 min-w-0 justify-start gap-px overflow-x-auto overflow-y-hidden bg-transparent p-1 [scrollbar-width:none]"
              >
                {source.files.map(({ name }) => (
                  <TabsTrigger key={name} value={name} className={barTab}>
                    <FileIcon name={name} className="size-3" />
                    {name}
                  </TabsTrigger>
                ))}
              </TabsList>
              <CopyButton text={file.text} label={`Copy ${file.name}`} className="ml-auto" />
            </div>
            {source.files.map(({ name, pre }) => (
              // The viewport, not the panel, is the stop for the Tab key. It scrolls with the arrow keys.
              <TabsContent key={name} value={name} tabIndex={-1} className="min-h-0">
                <ScrollArea
                  scrollbars="none"
                  className="size-full overflow-clip rounded-b-xl"
                  viewportClassName="scroll-fade-xy overscroll-none focus-visible:ring-inset"
                >
                  {pre}
                </ScrollArea>
              </TabsContent>
            ))}
          </Tabs>
        </TabsContent>
      </div>
    </Tabs>
  );
}
