import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { xUrl } from '@/site';

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-3.5">
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  );
}

function SocialLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      nativeButton={false}
      render={<a href={href} target="_blank" rel="noopener" />}
    >
      {children}
    </Button>
  );
}

export function SocialLinks() {
  return (
    <>
      <SocialLink href={xUrl} label="X">
        <XIcon />
      </SocialLink>
    </>
  );
}
