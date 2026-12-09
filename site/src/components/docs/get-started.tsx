'use client';

import type { ComponentType, SVGProps } from 'react';
import { useCopy } from '@/components/copy-button';
import { useAdapter } from '@/components/docs/adapter-tabs';
import { IconSwap } from '@/components/icon-swap';
import { CheckIcon, CopyIcon } from '@/components/icons';
import { ClaudeLogo } from '@/components/logo/claude';
import { CodexLogo } from '@/components/logo/codex';
import { CursorLogo } from '@/components/logo/cursor';
import { agentPrompt } from '@/content/agent-prompt';

const agentLogos = {
  Claude: ClaudeLogo,
  'Claude Code': ClaudeLogo,
  Codex: CodexLogo,
  Cursor: CursorLogo,
} satisfies Record<string, ComponentType<SVGProps<SVGSVGElement>>>;

/** The name of an agent with its logo in front, in a line of text. The logo and the name stay on the same line. */
export function Agent({ name }: { name: keyof typeof agentLogos }) {
  const Logo = agentLogos[name];

  return (
    <span className="whitespace-nowrap text-foreground">
      <Logo aria-hidden className="mr-1 inline-block size-3 align-(--icon-baseline) text-current" />
      {name}
    </span>
  );
}

/** The text about the agent prompt, with an inline button at the end that copies the prompt of the selected adapter. */
export function AgentSetup({ origin }: { origin: string }) {
  const [adapter] = useAdapter();
  const { copied, copy } = useCopy();

  return (
    <p className="m-0 text-muted-foreground">
      Or paste the prompt into <Agent name="Claude" />, <Agent name="Codex" />, <Agent name="Cursor" />, or another
      agent, and it sets up glimse for you.{' '}
      <button
        type="button"
        className="inline-flex cursor-pointer items-center gap-1 text-foreground underline-offset-3 hover:underline"
        onClick={() => copy(agentPrompt(adapter, origin))}
      >
        Copy the prompt for your agents
        <IconSwap swapped={copied} from={<CopyIcon className="size-3.5" />} to={<CheckIcon className="size-3.5" />} />
        <span className="sr-only" aria-live="polite">
          {copied ? 'Copied' : ''}
        </span>
      </button>
    </p>
  );
}
