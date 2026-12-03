import { Figure } from '@/components/docs/figure';
import { stateViews } from './orders';
import { OrdersSketch } from './orders-sketch';

/** Placeholder. The diagram of the orders machine comes here. */
export function StateDiagram({ caption }: { caption: string }) {
  return (
    <Figure caption={caption} className="flex items-center justify-center gap-6 p-8">
      <OrdersSketch view={stateViews.idle} />
      <OrdersSketch view={stateViews.loading} />
      <OrdersSketch view={stateViews.success} />
      <OrdersSketch view={stateViews.failure} />
    </Figure>
  );
}
