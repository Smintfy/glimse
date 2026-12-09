import type { ReactNode } from 'react';
import { Glimse } from 'glimse';

// A server component renders <Glimse /> directly: the 'use client' at the top of the package entry allows it.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Glimse />
      </body>
    </html>
  );
}
