import { LucideProvider } from 'lucide-react';
import type { Metadata } from 'next';
import { Geist_Mono, Inter } from 'next/font/google';
import { ThemeProvider } from 'next-themes';
import { DocumentAttributes } from '@/components/document-attributes';
import { TooltipProvider } from '@/components/ui/tooltip';
import { documentAttributesScript } from '@/document-attributes';
import { pitch } from '@/site';
import '@/app/site.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  metadataBase: new URL('https://kotick.smintfy.com'),
  title: { default: 'Kotick', template: '%s — Kotick' },
  description: pitch,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" suppressHydrationWarning className={`antialiased ${inter.variable} ${geistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: documentAttributesScript }} />
      </head>
      <body>
        <ThemeProvider attribute="class" disableTransitionOnChange>
          <DocumentAttributes />
          <TooltipProvider>
            {/* The demo apps set the Lucide default of 2 again, so their icons do not change. */}
            <LucideProvider strokeWidth={1.75}>{children}</LucideProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
