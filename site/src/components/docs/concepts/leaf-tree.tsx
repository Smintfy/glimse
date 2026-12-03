import type { ComponentType } from 'react';
import { Figure } from '@/components/docs/figure';
import { ReactLogo } from '@/components/logo/react';
import { StatelyLogo } from '@/components/logo/stately';
import { type Adapter, adapters } from '@/content/adapters';
import { orderStates } from './orders';
import { StateTree, type TreeRow } from './state-tree';

type StateNode = { name: string; children?: readonly StateNode[] };

type Machine = { root: StateNode; example: string; Logo: ComponentType<{ className?: string }> };

const machines: Record<Adapter, Machine> = {
  reducer: {
    root: { name: 'orders', children: orderStates.map((name) => ({ name })) },
    example: 'loading',
    Logo: ReactLogo,
  },
  // The tree of "Nested and parallel states" on /docs/xstate.
  xstate: {
    root: {
      name: 'checkout',
      children: [
        { name: 'shipping', children: [{ name: 'standard' }, { name: 'express' }] },
        {
          name: 'payment',
          children: [{ name: 'editing' }, { name: 'processing' }, { name: 'error' }, { name: 'success' }],
        },
      ],
    },
    example: 'payment.error',
    Logo: StatelyLogo,
  },
};

/** The rows of a tree from the top down. The root is the machine, so a path starts below it. */
function flatten(node: StateNode, path: readonly string[] = [], last: readonly boolean[] = []): TreeRow[] {
  const row: TreeRow = { id: path.join('.'), name: node.name, path, last, leaf: path.length > 0 && !node.children };
  const children = node.children ?? [];

  return [
    row,
    ...children.flatMap((child, index) =>
      flatten(child, [...path, child.name], [...last, index === children.length - 1]),
    ),
  ];
}

export function LeafTree({ caption }: { caption: string }) {
  return (
    <Figure caption={caption} className="grid gap-8 p-6 sm:grid-cols-[2fr_3fr] sm:gap-6">
      {adapters.map(({ id, label }) => {
        const { root, example, Logo } = machines[id];

        return (
          <div key={id} className="min-w-0">
            <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Logo className="size-3.5" />
              {label}
            </p>
            <StateTree
              label={`The states of the ${label} machine ${root.name}`}
              rows={flatten(root)}
              example={example}
            />
          </div>
        );
      })}
    </Figure>
  );
}
