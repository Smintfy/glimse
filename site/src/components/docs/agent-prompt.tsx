'use client';

import { CopyButton } from '@/components/copy-button';
import { useAdapter } from '@/components/docs/adapter-tabs';
import { agentPrompt } from '@/content/agent-prompt';

export function AgentPromptBlock({ origin }: { origin: string }) {
  const [adapter] = useAdapter();
  const prompt = agentPrompt(adapter, origin);

  return (
    <div className="my-6 flex items-start gap-2 rounded-xl py-2 pr-2 pl-4 shadow-edge">
      <code className="m-0 min-w-0 bg-transparent p-0 py-1.5 text-[0.8rem] break-words whitespace-pre-wrap shadow-none">
        {prompt}
      </code>
      <CopyButton text={prompt} label="Copy prompt" className="ml-auto shrink-0" />
    </div>
  );
}
