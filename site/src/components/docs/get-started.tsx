'use client';

import { cn } from 'cn';
import { Check, ChevronRight, Copy } from 'lucide-react';
import Link from 'next/link';
import { useCopy } from '@/components/copy-button';
import { useAdapter } from '@/components/docs/adapter-tabs';
import { Button, buttonVariants } from '@/components/ui/button';
import { agentPrompt } from '@/content/agent-prompt';

export function GetStartedActions({ origin, installHref }: { origin: string; installHref: string }) {
  const [adapter] = useAdapter();
  const { copied, copy } = useCopy();

  return (
    <div className="my-6 flex flex-wrap items-center gap-2">
      {/* The fill covers the border, so the button is as tall as the ring of the outline button. */}
      <Button className="gap-2 bg-clip-border font-normal has-data-[icon=inline-end]:pr-2.5" onClick={() => copy(agentPrompt(adapter, origin))}>
        Set up with agents
        {copied ? <Check data-icon="inline-end" className="size-3.5" /> : <Copy data-icon="inline-end" className="size-3.5" />}
        <span className="sr-only" aria-live="polite">
          {copied ? 'Copied' : ''}
        </span>
      </Button>
      {/* The Button render prop gives a link role="button", so this is a Link with the button styles. cn removes the classes that the outline variant overrides. */}
      <Link href={installHref} className={cn(buttonVariants({ variant: 'outline' }), 'font-normal')}>
        Get started
        <ChevronRight data-icon="inline-end" />
      </Link>
    </div>
  );
}
