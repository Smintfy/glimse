import type { ReactNode } from 'react';
import { Glimse } from 'glimse';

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
