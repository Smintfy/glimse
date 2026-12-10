import { cn } from '@/lib/utils';
import { JavaScriptLogo } from '@/components/logo/javascript';
import { ReactLogo } from '@/components/logo/react';
import { TypeScriptLogo } from '@/components/logo/typescript';

/** The icon of a file by its extension. `className` sets the size. The thin lines of the React logo need a larger scale to look the same size as the TypeScript logo. */
export function FileIcon({ name, className }: { name: string; className: string }) {
  if (name.endsWith('.tsx')) {
    return <ReactLogo aria-hidden className={cn(className, 'scale-110')} />;
  }

  if (name.endsWith('.ts')) {
    return <TypeScriptLogo aria-hidden className={className} />;
  }

  if (/\.[cm]?js$/.test(name)) {
    return <JavaScriptLogo aria-hidden className={className} />;
  }

  return null;
}
