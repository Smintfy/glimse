'use client';

import type { ComponentType, SVGProps } from 'react';
import { useCopy } from '@/components/copy-button';
import { useAdapter } from '@/components/docs/adapter-tabs';
import { CheckIcon, CopyIcon } from '@/components/icons';
import { ClaudeLogo } from '@/components/logo/claude';
import { CodexLogo } from '@/components/logo/codex';
import { CursorLogo } from '@/components/logo/cursor';
import { Button } from '@/components/ui/button';
import { agentPrompt } from '@/content/agent-prompt';

/** The name of an agent with its logo in front, in a line of text. The logo and the name stay on the same line. */
function Agent({ logo: Logo, name }: { logo: ComponentType<SVGProps<SVGSVGElement>>; name: string }) {
  return (
    <span className="whitespace-nowrap text-foreground">
      {/* -0.125em puts the center of the logo on the center of the lowercase letters. */}
      <Logo aria-hidden className="mr-1 inline-block size-3.5 align-[-0.125em] text-current" />
      {name}
    </span>
  );
}

/** The text about the agent prompt, and the button that copies the prompt of the selected adapter. */
export function AgentSetup({ origin }: { origin: string }) {
  const [adapter] = useAdapter();
  const { copied, copy } = useCopy();

  return (
    <div className="grid justify-items-start gap-3">
      <p className="m-0 text-muted-foreground">
        Or paste the prompt into <Agent logo={ClaudeLogo} name="Claude" />, <Agent logo={CodexLogo} name="Codex" />,{' '}
        <Agent logo={CursorLogo} name="Cursor" />, or another agent, and it sets up glimse for you.
      </p>
      <Button variant="outline" className="font-normal" onClick={() => copy(agentPrompt(adapter, origin))}>
        Set up with your agents
        {copied ? <CheckIcon data-icon="inline-end" className="size-4" /> : <CopyIcon data-icon="inline-end" className="size-4" />}
        <span className="sr-only" aria-live="polite">
          {copied ? 'Copied' : ''}
        </span>
      </Button>
    </div>
  );
}
