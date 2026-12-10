'use client';

import { useCopy } from '@/components/copy-button';
import { IconSwap } from '@/components/icon-swap';
import { CheckIcon, CopyIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

function MarkdownIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M6 15V9l3 3 3-3v6M15 12l2.5 3 2.5-3M17.5 15V9" />
    </svg>
  );
}

const action = 'font-normal text-muted-foreground';

export function PageActions({
  copy,
  markdownHref,
}: {
  copy: { label: string; text: string };
  markdownHref: string;
}) {
  const { copied, copy: copyText } = useCopy();

  return (
    <div className="-ml-2 flex flex-wrap items-center gap-1">
      <Button variant="ghost" size="sm" className={action} onClick={() => copyText(copy.text)}>
        <IconSwap swapped={copied} from={<CopyIcon className="size-4" />} to={<CheckIcon className="size-4" />} />
        {copy.label}
        <span className="sr-only" aria-live="polite">
          {copied ? 'Copied' : ''}
        </span>
      </Button>
      <Separator orientation="vertical" className="data-vertical:h-4 data-vertical:self-center" />
      <Button
        variant="ghost"
        size="sm"
        className={action}
        nativeButton={false}
        // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- The Button renders its children into the link.
        render={<a href={markdownHref} target="_blank" rel="noreferrer" />}
      >
        <MarkdownIcon className="size-4" />
        View as Markdown
      </Button>
    </div>
  );
}
