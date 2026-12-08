import type { ReactNode } from 'react';

/** The heading of the overview, with the intro below it. The overview shows no page title and no page actions. */
export function Hero({ children }: { children: ReactNode }) {
  return (
    // The top padding puts the first line of the heading level with the first link of the sidebar.
    <header className="mb-8 pt-[calc(var(--spacing-nav-start)-var(--spacing-column-top))]">
      <h1 className="text-4xl leading-heading text-balance">
        Preview and debug your state machine interfaces.
      </h1>
      <div className="mt-4 *:text-balance">{children}</div>
    </header>
  );
}
