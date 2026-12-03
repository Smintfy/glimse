import { Figure } from '@/components/docs/figure';

/** Placeholder. The trees of a reducer machine and an XState machine come here. */
export function LeafTree({ caption }: { caption: string }) {
  return (
    <Figure caption={caption} className="p-8 text-center font-mono text-xs text-muted-foreground">
      payment.error
    </Figure>
  );
}
