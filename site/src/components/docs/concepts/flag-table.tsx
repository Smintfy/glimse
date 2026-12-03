import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { Figure } from '@/components/docs/figure';
import { flagCombinations, flagsView, orderFlags, stateOfFlags } from './orders';
import { OrdersSketch } from './orders-sketch';

const columns = flagCombinations.map((flags) => ({ flags, state: stateOfFlags(flags), key: JSON.stringify(flags) }));
const stateCount = columns.filter(({ state }) => state !== undefined).length;

/** The quiet tint behind the group of combinations that are not states, rounded at the outer corners of the group. */
function groupTint(index: number, edge: 'top' | 'middle' | 'bottom') {
  if (index < stateCount) return undefined;

  const first = index === stateCount;
  const last = index === columns.length - 1;

  return cn(
    'bg-destructive/5',
    edge === 'top' && first && 'rounded-tl-xl',
    edge === 'top' && last && 'rounded-tr-xl',
    edge === 'bottom' && first && 'rounded-bl-xl',
    edge === 'bottom' && last && 'rounded-br-xl',
  );
}

// The shadcn `Table` adds a frame and a header fill. This figure is a diagram, so it uses plain table elements.
export function FlagTable({ caption }: { caption: string }) {
  return (
    <Figure caption={caption} className="overflow-x-auto p-6">
      <table className="w-full min-w-[600px] table-fixed border-separate border-spacing-0">
        <caption className="sr-only">
          The eight combinations of the flags isLoading, error and orders, and what the page shows for each one.
        </caption>
        <colgroup>
          <col className="w-[80px]" />
          {columns.map(({ key }) => (
            <col key={key} />
          ))}
        </colgroup>
        <thead>
          <tr className="text-xs">
            <td />
            <th scope="colgroup" colSpan={stateCount} className="py-1.5 font-normal text-muted-foreground">
              The four states
            </th>
            <th
              scope="colgroup"
              colSpan={columns.length - stateCount}
              className="rounded-t-xl bg-destructive/5 py-1.5 font-normal text-destructive"
            >
              Not states
            </th>
          </tr>
          <tr>
            <td />
            {columns.map(({ key, state }, index) => (
              <th key={key} scope="col" className={cn('h-9 pb-1 align-middle font-normal', groupTint(index, 'middle'))}>
                {state === undefined ? (
                  <>
                    <XIcon aria-hidden className="mx-auto size-3.5 text-destructive" />
                    <span className="sr-only">Not a state</span>
                  </>
                ) : (
                  <code>{state}</code>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orderFlags.map((flag) => (
            <tr key={flag}>
              <th scope="row" className="h-7 text-left font-mono text-xs font-normal text-muted-foreground">
                {flag}
              </th>
              {columns.map(({ key, flags }, index) => (
                <td key={key} className={cn('text-center', groupTint(index, 'middle'))}>
                  <span
                    className={cn(
                      'mx-auto block size-2 rounded-full',
                      flags[flag] ? 'bg-foreground' : 'border border-(--input-hover)',
                    )}
                  />
                  <span className="sr-only">{flags[flag] ? 'true' : 'false'}</span>
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row" className="pt-4 pr-2 text-left align-top text-xs font-normal text-muted-foreground">
              The page shows
            </th>
            {columns.map(({ key, flags }, index) => (
              <td key={key} className={cn('pt-4 pb-3 align-top', groupTint(index, 'bottom'))}>
                <OrdersSketch view={flagsView(flags)} className="mx-auto text-[6px]" />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </Figure>
  );
}
