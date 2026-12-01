import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/logo';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { Separator } from '@/components/ui/separator';
import { Switcher } from '@/app/redesign/_board/switcher';

export const metadata: Metadata = {
  title: { default: 'Panel redesign', template: '%s, panel redesign' },
  description: 'Six candidates for the kotick panel, each with every state laid out.',
  robots: { index: false, follow: false },
};

export default function RedesignLayout({ children }: LayoutProps<'/redesign'>) {
  return (
    <>
      <header className="sticky top-0 z-20 flex h-bar items-center gap-3 border-b bg-background px-8 max-md:px-4">
        <Link href="/" aria-label="kotick home" className="rounded-sm">
          <Logo className="size-5" />
        </Link>
        <Separator orientation="vertical" className="mx-0.5 bg-input data-vertical:h-4 data-vertical:self-center" />
        <span className="mr-3 text-sm whitespace-nowrap text-muted-foreground max-lg:hidden">Panel redesign</span>
        <Switcher />
        <div className="ml-auto flex-none">
          <ThemeSwitcher />
        </div>
      </header>
      {children}
    </>
  );
}
