import { Figure } from '@/components/docs/figure';
import { flagCombinations, flagsView } from './orders';
import { OrdersSketch } from './orders-sketch';

/** Placeholder. The table of the flag combinations comes here. */
export function FlagTable({ caption }: { caption: string }) {
  return (
    <Figure caption={caption} className="flex items-start justify-center gap-3 p-8">
      {flagCombinations.map((flags) => (
        <OrdersSketch key={JSON.stringify(flags)} view={flagsView(flags)} className="text-[7px]" />
      ))}
    </Figure>
  );
}
